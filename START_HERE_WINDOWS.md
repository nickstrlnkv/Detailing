# 🎯 НАЧНИТЕ ОТСЮДА - Тестирование на Windows

Привет! Это краткая инструкция для тестирования приложения на вашем Windows ПК.

## ✅ Что у вас уже есть

- ✅ Проект в `C:\Users\Nikita\source\repos\Detailing`
- ✅ Docker Desktop (нужно установить, если еще нет)

## 🚀 Запуск за 3 шага

### Шаг 1: Установите Docker Desktop (если еще не установлен)

1. Скачайте: https://www.docker.com/products/docker-desktop/
2. Установите и запустите
3. Дождитесь зеленой иконки Docker в трее

### Шаг 2: Создайте .env файл

Откройте **PowerShell** в папке проекта и выполните:

```powershell
cd C:\Users\Nikita\source\repos\Detailing
.\create-env.ps1
```

**Или вручную:**

```powershell
cd C:\Users\Nikita\source\repos\Detailing
Copy-Item .env.example .env
```

### Шаг 3: Запустите приложение

```powershell
docker-compose up -d
```

Подождите 5-10 минут. Docker скачает образы и соберет приложение.

### Шаг 4: Откройте браузер

```
http://localhost
```

## 🎉 Готово!

Приложение работает:
- **Frontend**: http://localhost
- **Backend API**: http://localhost/api
- **Swagger**: http://localhost/api (если настроен)

## 🔍 Проверка работы

### Проверьте статус контейнеров:

```powershell
docker-compose ps
```

Должно быть 3 контейнера в статусе `Up`:
- `detailing-postgres`
- `detailing-backend`
- `detailing-frontend`

### Проверьте активацию:

```powershell
docker-compose logs backend | Select-String "активирована"
```

Должно показать:
```
info: Программа автоматически активирована через переменную окружения
info: Программа активирована
```

### Проверьте логи:

```powershell
# Все логи
docker-compose logs -f

# Только backend
docker-compose logs -f backend

# Только frontend
docker-compose logs -f frontend
```

Нажмите `Ctrl+C` чтобы выйти из просмотра логов.

## 🛠️ Управление приложением

### Остановить:
```powershell
docker-compose stop
```

### Запустить снова:
```powershell
docker-compose start
```

### Перезапустить:
```powershell
docker-compose restart
```

### Удалить (данные БД сохранятся):
```powershell
docker-compose down
```

### Пересобрать и запустить:
```powershell
docker-compose up -d --build
```

## ⚠️ Если что-то не работает

### Проблема: Порт 80 занят

**Ошибка:**
```
Error: bind: address already in use
```

**Решение 1: Найти и остановить процесс**
```powershell
netstat -ano | findstr :80
# Найдите PID и остановите:
taskkill /PID <PID> /F
```

**Решение 2: Изменить порт**

Откройте `docker-compose.yml`, найдите:
```yaml
frontend:
  ports:
    - "80:80"
```

Измените на:
```yaml
frontend:
  ports:
    - "8080:80"
```

Затем откройте: `http://localhost:8080`

### Проблема: Контейнер backend падает

```powershell
# Проверьте логи
docker-compose logs backend

# Если видите "Программа не активирована"
# Проверьте .env файл:
Get-Content .env

# Пересоздайте контейнер:
docker-compose down
docker-compose up -d
```

### Проблема: Docker Desktop не запускается

1. Убедитесь, что WSL 2 установлен:
   ```powershell
   wsl --list --verbose
   ```

2. Обновите WSL:
   ```powershell
   wsl --update
   ```

3. Перезапустите компьютер

### Проблема: .env файл не создается

```powershell
# Создайте вручную через PowerShell:
@"
POSTGRES_PASSWORD=bmwtop123
JWT_SECRET_KEY=SuperSecretKey12345SuperSecretKey12345SuperSecretKey12345
ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
"@ | Out-File -FilePath .env -Encoding UTF8
```

## 📖 Подробные инструкции

Если нужна более подробная информация:

- **Windows-специфичная инструкция**: [WINDOWS_DOCKER_GUIDE.md](./WINDOWS_DOCKER_GUIDE.md)
- **Быстрый старт**: [WINDOWS_QUICK_START.md](./WINDOWS_QUICK_START.md)
- **Активация**: [ACTIVATION_GUIDE.md](./ACTIVATION_GUIDE.md)
- **Полный деплой**: [DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md)

## 🆘 Нужна помощь?

1. Проверьте логи: `docker-compose logs -f`
2. Проверьте статус: `docker-compose ps`
3. Проверьте .env: `Get-Content .env`
4. Смотрите раздел "Если что-то не работает" выше
5. Читайте подробные инструкции в документации

## 🎓 Полезные команды

```powershell
# Просмотр всех контейнеров
docker ps -a

# Просмотр образов
docker images

# Статистика использования ресурсов
docker stats

# Использование дискового пространства
docker system df

# Очистка неиспользуемых образов
docker image prune -a

# Войти в контейнер (для отладки)
docker exec -it detailing-backend bash
```

## ✅ Чеклист успешного запуска

- [ ] Docker Desktop установлен и запущен (зеленая иконка)
- [ ] Файл `.env` создан в `C:\Users\Nikita\source\repos\Detailing`
- [ ] Выполнена команда `docker-compose up -d`
- [ ] Команда `docker-compose ps` показывает 3 контейнера `Up`
- [ ] Логи показывают "Программа активирована"
- [ ] Браузер открывает http://localhost
- [ ] Приложение загружается и работает

---

**Успешного тестирования! 🚀**

Если всё работает, можете начинать использовать приложение.
Если есть проблемы - смотрите раздел "Если что-то не работает" или подробную документацию.
