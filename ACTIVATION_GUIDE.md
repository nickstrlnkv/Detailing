# 🔐 Руководство по активации приложения

Приложение Detailing требует активации для работы. Есть несколько способов активации в зависимости от среды запуска.

## 📋 Способы активации

### **1. Docker (Рекомендуется для production)**

Самый простой способ - через переменную окружения в `.env` файле.

#### Шаги:

```bash
# 1. Создайте .env файл
cp .env.example .env

# 2. Отредактируйте .env и установите ключ активации
nano .env
```

В `.env` файле:

```env
# Activation Key
ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
```

```bash
# 3. Запустите Docker
docker-compose up -d
```

✅ **Приложение автоматически активируется при старте!**

---

### **2. Локальная разработка (без Docker)**

При локальном запуске есть 3 варианта:

#### **Вариант A: Переменная окружения (рекомендуется)**

**Windows (PowerShell):**
```powershell
$env:ACTIVATION_KEY="3C90L5H6MSC969NO72HRCR5T2DDMOI"
cd Detailing.Api
dotnet run
```

**Windows (CMD):**
```cmd
set ACTIVATION_KEY=3C90L5H6MSC969NO72HRCR5T2DDMOI
cd Detailing.Api
dotnet run
```

**Linux/Mac:**
```bash
export ACTIVATION_KEY="3C90L5H6MSC969NO72HRCR5T2DDMOI"
cd Detailing.Api
dotnet run
```

#### **Вариант B: Файл .activation**

Создайте файл `.activation` в корне проекта `Detailing.Api/`:

```bash
cd Detailing.Api
echo "3C90L5H6MSC969NO72HRCR5T2DDMOI" > .activation
dotnet run
```

#### **Вариант C: Интерактивный ввод**

Просто запустите приложение, и оно попросит ввести ключ:

```bash
cd Detailing.Api
dotnet run
```

Программа покажет:
```
╔════════════════════════════════════════════════════════╗
║  ТРЕБУЕТСЯ АКТИВАЦИЯ ПРОГРАММЫ                         ║
╠════════════════════════════════════════════════════════╣
║  Для продолжения работы введите ключ активации         ║
╚════════════════════════════════════════════════════════╝

Введите ключ активации: _
```

Введите ключ: `3C90L5H6MSC969NO72HRCR5T2DDMOI`

---

## 🔑 Получение ключа активации

### Дефолтный ключ (для тестирования):
```
3C90L5H6MSC969NO72HRCR5T2DDMOI
```

### Для production:
Измените ключ на свой уникальный в `.env` файле:

```env
ACTIVATION_KEY=ваш_уникальный_ключ_активации_минимум_20_символов
```

---

## 🔄 Приоритет активации

Система проверяет активацию в следующем порядке:

1. **Файл `.activation`** - если существует и содержит валидный ключ
2. **Переменная окружения `ACTIVATION_KEY`** - автоматически создаст файл `.activation`
3. **Интерактивный ввод** - только если запущено в терминале (не работает в Docker)

---

## 🐳 Docker: Как это работает

При запуске в Docker:

1. `docker-compose.yml` передает `ACTIVATION_KEY` из `.env` в контейнер
2. Backend читает переменную окружения при старте
3. Автоматически создается файл `.activation` (если возможно)
4. Приложение активировано ✅

**Логи при успешной активации:**
```
info: Detailing.Core.Services.ActivationService[0]
      Обнаружен ключ активации в переменных окружения
info: Detailing.Core.Services.ActivationService[0]
      Программа автоматически активирована через переменную окружения
info: Detailing.Core.Services.ActivationService[0]
      Программа активирована
```

---

## ⚠️ Troubleshooting

### Проблема: "Программа не активирована"

**В Docker:**
```bash
# Проверьте, что .env файл существует
cat .env

# Проверьте логи
docker-compose logs backend | grep -i activation

# Пересоздайте контейнер
docker-compose down
docker-compose up -d
```

**Локально:**
```bash
# Проверьте переменную окружения
echo $ACTIVATION_KEY  # Linux/Mac
echo %ACTIVATION_KEY%  # Windows CMD
echo $env:ACTIVATION_KEY  # Windows PowerShell

# Или создайте файл .activation
echo "3C90L5H6MSC969NO72HRCR5T2DDMOI" > .activation
```

### Проблема: "Неверный ключ активации"

Убедитесь, что:
- Ключ скопирован полностью (30 символов)
- Нет лишних пробелов в начале/конце
- Регистр символов совпадает

### Проблема: Контейнер постоянно перезапускается

```bash
# Проверьте логи
docker-compose logs backend

# Если видите "Программа не активирована. Завершение работы."
# Проверьте .env файл:
cat .env | grep ACTIVATION_KEY
```

---

## 🔒 Безопасность

### Для production:

1. **Измените дефолтный ключ!**
   ```env
   ACTIVATION_KEY=ваш_секретный_уникальный_ключ_минимум_30_символов
   ```

2. **Не коммитьте `.env` в Git**
   - Файл уже в `.gitignore`
   - Используйте `.env.example` как шаблон

3. **Ограничьте доступ к `.env`**
   ```bash
   chmod 600 .env  # Только владелец может читать
   ```

4. **Используйте Docker secrets (опционально)**
   Для максимальной безопасности используйте Docker Swarm secrets.

---

## 📝 Примеры использования

### Пример 1: Первый запуск на сервере

```bash
# 1. Клонируем репозиторий
git clone <repo-url>
cd Detailing

# 2. Создаем .env с ключом активации
cat > .env << EOF
POSTGRES_PASSWORD=secure_password
JWT_SECRET_KEY=very_long_secret_key_for_jwt_tokens_minimum_64_chars
ACTIVATION_KEY=my_unique_activation_key_2024
EOF

# 3. Запускаем
docker-compose up -d

# 4. Проверяем активацию
docker-compose logs backend | grep -i "активирована"
```

### Пример 2: Локальная разработка

```bash
# Вариант 1: С переменной окружения
export ACTIVATION_KEY="3C90L5H6MSC969NO72HRCR5T2DDMOI"
cd Detailing.Api && dotnet run

# Вариант 2: С файлом .activation
cd Detailing.Api
echo "3C90L5H6MSC969NO72HRCR5T2DDMOI" > .activation
dotnet run
```

### Пример 3: Смена ключа активации

```bash
# 1. Остановите приложение
docker-compose down

# 2. Измените ключ в .env
nano .env
# Измените ACTIVATION_KEY=новый_ключ

# 3. Удалите старый файл активации (если есть)
rm Detailing.Api/.activation

# 4. Перезапустите
docker-compose up -d
```

---

## ✅ Проверка активации

### Через логи:
```bash
docker-compose logs backend | grep -i activation
```

Должно быть:
```
info: Detailing.Core.Services.ActivationService[0]
      Программа активирована
```

### Через API:
```bash
curl http://localhost/api/health
```

Если активация успешна, API будет отвечать.

---

## 🆘 Поддержка

Если возникли проблемы с активацией:

1. Проверьте логи: `docker-compose logs backend`
2. Проверьте `.env` файл: `cat .env | grep ACTIVATION_KEY`
3. Убедитесь, что ключ правильный (30 символов)
4. Попробуйте пересоздать контейнер: `docker-compose up -d --force-recreate backend`

---

**Готово!** Ваше приложение активировано и готово к работе. 🎉
