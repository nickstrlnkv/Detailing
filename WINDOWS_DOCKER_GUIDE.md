# 🪟 Запуск на Windows с Docker Desktop

Пошаговое руководство для тестирования приложения на Windows.

## 📋 Требования

1. **Docker Desktop для Windows**
   - Скачать: https://www.docker.com/products/docker-desktop/
   - Минимум 4GB RAM, 20GB свободного места
   - WSL 2 (рекомендуется) или Hyper-V

2. **Git для Windows** (если еще не установлен)
   - Скачать: https://git-scm.com/download/win

## 🚀 Быстрый старт

### Шаг 1: Установка Docker Desktop

1. Скачайте и установите Docker Desktop
2. Запустите Docker Desktop
3. Дождитесь запуска (иконка Docker в трее должна быть зеленой)
4. Откройте PowerShell или CMD и проверьте:

```powershell
docker --version
docker-compose --version
```

Должно показать версии, например:
```
Docker version 24.0.6
Docker Compose version v2.23.0
```

### Шаг 2: Клонирование проекта (если еще не сделано)

Откройте **PowerShell** или **Git Bash**:

```powershell
# Перейдите в нужную папку
cd C:\Users\Nikita\source\repos

# Если проект уже есть, пропустите этот шаг
# git clone <your-repo-url>
cd Detailing
```

### Шаг 3: Создание .env файла

**Вариант A: Через PowerShell**

```powershell
# Перейдите в папку проекта
cd C:\Users\Nikita\source\repos\Detailing

# Скопируйте .env.example в .env
Copy-Item .env.example .env

# Откройте файл в блокноте для редактирования
notepad .env
```

**Вариант B: Через CMD**

```cmd
cd C:\Users\Nikita\source\repos\Detailing
copy .env.example .env
notepad .env
```

**Вариант C: Вручную**

1. Откройте папку проекта в Проводнике
2. Найдите файл `.env.example`
3. Скопируйте его (Ctrl+C, Ctrl+V)
4. Переименуйте копию в `.env` (уберите `.example`)
5. Откройте `.env` в любом текстовом редакторе

### Шаг 4: Настройка .env файла

Откройте `.env` и убедитесь, что там есть:

```env
# PostgreSQL Configuration
POSTGRES_PASSWORD=bmwtop123

# JWT Configuration
JWT_SECRET_KEY=SuperSecretKey12345SuperSecretKey12345SuperSecretKey12345

# Activation Key
ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
```

**Для тестирования** можно оставить как есть.

**Для production** измените все значения на безопасные:

```env
POSTGRES_PASSWORD=ваш_безопасный_пароль_123
JWT_SECRET_KEY=очень_длинный_секретный_ключ_минимум_64_символа_для_jwt
ACTIVATION_KEY=ваш_уникальный_ключ_активации_минимум_20_символов
```

Сохраните файл (Ctrl+S) и закройте.

### Шаг 5: Запуск приложения

Откройте **PowerShell** в папке проекта:

```powershell
# Убедитесь, что вы в папке проекта
cd C:\Users\Nikita\source\repos\Detailing

# Запустите Docker Compose
docker-compose up -d
```

**Что происходит:**
1. Docker скачает необходимые образы (PostgreSQL, .NET, Node.js)
2. Соберет Backend и Frontend
3. Запустит все контейнеры
4. Инициализирует базу данных
5. Автоматически активирует приложение

Это может занять **5-10 минут** при первом запуске.

### Шаг 6: Проверка статуса

```powershell
# Проверьте статус контейнеров
docker-compose ps
```

Должно показать 3 контейнера в статусе `Up`:
```
NAME                    STATUS
detailing-postgres      Up
detailing-backend       Up
detailing-frontend      Up
```

### Шаг 7: Проверка активации

```powershell
# Проверьте логи backend
docker-compose logs backend | Select-String "активирована"
```

Должно показать:
```
info: Программа автоматически активирована через переменную окружения
info: Программа активирована
```

### Шаг 8: Открытие приложения

Откройте браузер и перейдите:

**Frontend:**
```
http://localhost
```

**Backend API (Swagger):**
```
http://localhost/api
```

**Health Check:**
```
http://localhost/api/health
```

## 🎯 Полезные команды для Windows

### Просмотр логов

```powershell
# Все контейнеры
docker-compose logs -f

# Только backend
docker-compose logs -f backend

# Только frontend
docker-compose logs -f frontend

# Только PostgreSQL
docker-compose logs -f postgres

# Последние 50 строк
docker-compose logs --tail=50 backend
```

### Перезапуск

```powershell
# Перезапустить все
docker-compose restart

# Перезапустить конкретный сервис
docker-compose restart backend
docker-compose restart frontend
```

### Остановка

```powershell
# Остановить контейнеры (данные сохранятся)
docker-compose stop

# Остановить и удалить контейнеры (данные БД сохранятся)
docker-compose down

# Остановить и удалить ВСЁ включая данные БД (ОСТОРОЖНО!)
docker-compose down -v
```

### Пересборка

```powershell
# Пересобрать и перезапустить
docker-compose up -d --build

# Пересобрать только backend
docker-compose up -d --build --no-deps backend

# Пересобрать только frontend
docker-compose up -d --build --no-deps frontend
```

### Очистка

```powershell
# Удалить неиспользуемые образы
docker image prune -a

# Удалить всё неиспользуемое
docker system prune -a

# Освободить место (удалит volumes!)
docker system prune -a --volumes
```

## 🐛 Troubleshooting для Windows

### Проблема 1: Docker Desktop не запускается

**Решение:**
1. Убедитесь, что WSL 2 установлен:
   ```powershell
   wsl --list --verbose
   ```
2. Обновите WSL:
   ```powershell
   wsl --update
   ```
3. Перезапустите Docker Desktop

### Проблема 2: Порт 80 занят

**Ошибка:**
```
Error: bind: address already in use
```

**Решение A: Найти и остановить процесс**
```powershell
# Найти процесс на порту 80
netstat -ano | findstr :80

# Остановить процесс (замените PID на найденный)
taskkill /PID <PID> /F
```

**Решение B: Изменить порт**

Откройте `docker-compose.yml` и измените:
```yaml
frontend:
  ports:
    - "8080:80"  # Вместо 80:80
```

Затем откройте: `http://localhost:8080`

### Проблема 3: .env файл не читается

**Причина:** Неправильная кодировка или скрытое расширение

**Решение:**
```powershell
# Проверьте, что файл называется именно .env (без расширения)
Get-ChildItem -Force | Where-Object {$_.Name -eq ".env"}

# Пересоздайте файл через PowerShell
@"
POSTGRES_PASSWORD=bmwtop123
JWT_SECRET_KEY=SuperSecretKey12345SuperSecretKey12345SuperSecretKey12345
ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
"@ | Out-File -FilePath .env -Encoding UTF8
```

### Проблема 4: Контейнер backend падает

**Проверьте логи:**
```powershell
docker-compose logs backend
```

**Если видите "Программа не активирована":**
```powershell
# Проверьте .env файл
Get-Content .env

# Убедитесь, что ACTIVATION_KEY присутствует
Get-Content .env | Select-String "ACTIVATION_KEY"

# Пересоздайте контейнер
docker-compose down
docker-compose up -d
```

### Проблема 5: База данных не инициализируется

```powershell
# Удалите volume и пересоздайте
docker-compose down -v
docker-compose up -d

# Проверьте логи PostgreSQL
docker-compose logs postgres
```

### Проблема 6: Медленная сборка

**Причина:** Антивирус сканирует файлы Docker

**Решение:**
1. Откройте настройки Windows Security
2. Добавьте исключения:
   - `C:\ProgramData\Docker`
   - `C:\Users\<Username>\AppData\Local\Docker`
   - Папку вашего проекта

### Проблема 7: Ошибка "drive not shared"

**Решение:**
1. Откройте Docker Desktop
2. Settings → Resources → File Sharing
3. Добавьте диск `C:\` (или где находится проект)
4. Apply & Restart

## 📊 Мониторинг в Docker Desktop

### Через GUI Docker Desktop:

1. Откройте Docker Desktop
2. Перейдите в раздел **Containers**
3. Найдите `detailing` группу
4. Кликните на контейнер для просмотра:
   - Логов
   - Статистики (CPU, Memory)
   - Файлов
   - Терминала

### Через PowerShell:

```powershell
# Статистика в реальном времени
docker stats

# Использование дискового пространства
docker system df

# Информация о контейнере
docker inspect detailing-backend
```

## 🧪 Тестирование API

### Через PowerShell (Invoke-WebRequest):

```powershell
# Health Check
Invoke-WebRequest -Uri http://localhost/api/health

# Должно вернуть:
# StatusCode: 200
# Content: {"status":"healthy","timestamp":"..."}
```

### Через curl (если установлен):

```powershell
curl http://localhost/api/health
```

### Через браузер:

Откройте Swagger UI:
```
http://localhost/api
```

## 📝 Создание .env файла - все способы

### Способ 1: PowerShell (рекомендуется)

```powershell
# Создать .env с содержимым
@"
# PostgreSQL Configuration
POSTGRES_PASSWORD=bmwtop123

# JWT Configuration
JWT_SECRET_KEY=SuperSecretKey12345SuperSecretKey12345SuperSecretKey12345

# Activation Key
ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
"@ | Out-File -FilePath .env -Encoding UTF8 -NoNewline
```

### Способ 2: CMD

```cmd
(
echo # PostgreSQL Configuration
echo POSTGRES_PASSWORD=bmwtop123
echo.
echo # JWT Configuration
echo JWT_SECRET_KEY=SuperSecretKey12345SuperSecretKey12345SuperSecretKey12345
echo.
echo # Activation Key
echo ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
) > .env
```

### Способ 3: Notepad

```powershell
notepad .env
```

Вставьте:
```
POSTGRES_PASSWORD=bmwtop123
JWT_SECRET_KEY=SuperSecretKey12345SuperSecretKey12345SuperSecretKey12345
ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
```

Сохраните как `.env` (убедитесь, что "Тип файла" = "Все файлы")

### Способ 4: VS Code

```powershell
code .env
```

Вставьте содержимое и сохраните (Ctrl+S)

## ✅ Чеклист для успешного запуска

- [ ] Docker Desktop установлен и запущен
- [ ] Зеленая иконка Docker в трее
- [ ] Файл `.env` создан в корне проекта
- [ ] В `.env` есть `ACTIVATION_KEY`
- [ ] Порт 80 свободен (или изменен в docker-compose.yml)
- [ ] Выполнена команда `docker-compose up -d`
- [ ] Все 3 контейнера в статусе `Up`
- [ ] Логи показывают "Программа активирована"
- [ ] Браузер открывает http://localhost

## 🎉 Готово!

Если все шаги выполнены, приложение должно работать:

- **Frontend**: http://localhost
- **Backend API**: http://localhost/api
- **Health Check**: http://localhost/api/health

## 📞 Дополнительная помощь

Если что-то не работает:

1. Проверьте логи: `docker-compose logs -f`
2. Проверьте статус: `docker-compose ps`
3. Проверьте .env: `Get-Content .env`
4. Смотрите раздел Troubleshooting выше
5. Полная документация: `DOCKER_DEPLOYMENT.md`

---

**Успешного тестирования!** 🚀
