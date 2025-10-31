# 🔐 Активация - Шпаргалка

## 🐳 Docker (Production)

```bash
# .env файл
ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI

# Запуск
docker-compose up -d

# Проверка
docker-compose logs backend | grep -i "активирована"
```

## 💻 Локальная разработка

### Windows PowerShell
```powershell
$env:ACTIVATION_KEY="3C90L5H6MSC969NO72HRCR5T2DDMOI"
cd Detailing.Api
dotnet run
```

### Linux/Mac
```bash
export ACTIVATION_KEY="3C90L5H6MSC969NO72HRCR5T2DDMOI"
cd Detailing.Api
dotnet run
```

### Файл .activation
```bash
cd Detailing.Api
echo "3C90L5H6MSC969NO72HRCR5T2DDMOI" > .activation
dotnet run
```

## 🔑 Дефолтный ключ

```
3C90L5H6MSC969NO72HRCR5T2DDMOI
```

## ⚠️ Troubleshooting

```bash
# Проверить логи
docker-compose logs backend | grep activation

# Проверить .env
cat .env | grep ACTIVATION_KEY

# Пересоздать контейнер
docker-compose up -d --force-recreate backend
```

## 📖 Полная документация

[ACTIVATION_GUIDE.md](./ACTIVATION_GUIDE.md)
