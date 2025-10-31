# 🪟 Windows - Быстрый старт

## 🚀 Запуск за 5 минут

### 1. Убедитесь, что Docker Desktop запущен

Проверьте зеленую иконку Docker в трее Windows.

### 2. Откройте PowerShell в папке проекта

```powershell
cd C:\Users\Nikita\source\repos\Detailing
```

### 3. Создайте .env файл

**Вариант A: Автоматически**
```powershell
Copy-Item .env.example .env
```

**Вариант B: Вручную**
```powershell
@"
POSTGRES_PASSWORD=bmwtop123
JWT_SECRET_KEY=SuperSecretKey12345SuperSecretKey12345SuperSecretKey12345
ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
"@ | Out-File -FilePath .env -Encoding UTF8
```

### 4. Запустите приложение

```powershell
docker-compose up -d
```

Подождите 5-10 минут при первом запуске.

### 5. Проверьте статус

```powershell
docker-compose ps
```

Все 3 контейнера должны быть `Up`.

### 6. Откройте браузер

```
http://localhost
```

## ✅ Готово!

---

## 🔧 Полезные команды

```powershell
# Логи
docker-compose logs -f

# Перезапуск
docker-compose restart

# Остановка
docker-compose stop

# Удаление (данные БД сохранятся)
docker-compose down
```

## ⚠️ Проблемы?

### Порт 80 занят?

Измените в `docker-compose.yml`:
```yaml
frontend:
  ports:
    - "8080:80"
```

Затем: `http://localhost:8080`

### Контейнер падает?

```powershell
# Проверьте логи
docker-compose logs backend

# Проверьте .env
Get-Content .env | Select-String "ACTIVATION_KEY"

# Пересоздайте
docker-compose down
docker-compose up -d
```

## 📖 Подробная инструкция

[WINDOWS_DOCKER_GUIDE.md](./WINDOWS_DOCKER_GUIDE.md)
