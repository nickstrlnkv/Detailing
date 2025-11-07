# 🚀 Настройка CI/CD для автоматического деплоя

## Что это дает?

После настройки при каждом `git push origin production` приложение автоматически обновится на сервере:
1. Код подтянется с GitHub
2. Docker контейнеры пересоберутся
3. Приложение перезапустится

## 📋 Шаги настройки

### 1. Создание SSH ключа для GitHub Actions

На **вашем локальном компьютере** выполните:

```bash
# Генерируем новый SSH ключ (без пароля!)
ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/github_actions_key -N ""

# Выводим приватный ключ (скопируйте его полностью)
cat ~/.ssh/github_actions_key

# Выводим публичный ключ (скопируйте его полностью)
cat ~/.ssh/github_actions_key.pub
```

### 2. Добавление публичного ключа на сервер

На **сервере** выполните:

```bash
# Подключаемся к серверу
ssh root@ваш_сервер

# Добавляем публичный ключ в authorized_keys
echo "ВСТАВЬТЕ_СЮДА_ПУБЛИЧНЫЙ_КЛЮЧ" >> ~/.ssh/authorized_keys

# Проверяем права доступа
chmod 600 ~/.ssh/authorized_keys
chmod 700 ~/.ssh
```

### 3. Настройка GitHub Secrets

Перейдите в репозиторий на GitHub:
1. **Settings** → **Secrets and variables** → **Actions**
2. Нажмите **New repository secret**
3. Добавьте следующие секреты:

#### SERVER_HOST
- **Name:** `SERVER_HOST`
- **Value:** IP адрес или домен вашего сервера (например: `123.45.67.89` или `detailing.example.com`)

#### SERVER_USER
- **Name:** `SERVER_USER`
- **Value:** `root` (или другой пользователь с доступом к Docker)

#### SERVER_SSH_KEY
- **Name:** `SERVER_SSH_KEY`
- **Value:** Приватный ключ из `~/.ssh/github_actions_key` (весь текст, включая `-----BEGIN OPENSSH PRIVATE KEY-----` и `-----END OPENSSH PRIVATE KEY-----`)

#### SERVER_PORT
- **Name:** `SERVER_PORT`
- **Value:** `22` (или другой порт SSH, если изменен)

### 4. Проверка настройки

После добавления всех секретов:

```bash
# Коммитим workflow файл
git add .github/workflows/deploy-production.yml
git commit -m "Add CI/CD workflow"
git push origin production
```

Перейдите в **Actions** на GitHub и проверьте статус деплоя.

## 🔧 Настройка путей (если отличаются)

Если путь к проекту на сервере отличается от `~/detailing_web/Detailing`, отредактируйте файл `.github/workflows/deploy-production.yml`:

```yaml
script: |
  cd ~/ВАШ_ПУТЬ/Detailing  # Измените этот путь
  # остальной код...
```

## 📊 Мониторинг деплоя

После каждого push в `production`:
1. Перейдите в **Actions** на GitHub
2. Увидите запущенный workflow "Deploy to Production"
3. Можете следить за логами в реальном времени
4. Получите уведомление об успехе/ошибке

## ⚠️ Важные замечания

### Локальные изменения на сервере
Если у вас есть файлы, которые должны оставаться локальными на сервере (например, `docker-compose.yml` с production настройками), добавьте их в `.gitignore` или используйте `git stash`.

### Downtime при деплое
Во время деплоя приложение будет недоступно ~1-2 минуты (время пересборки контейнеров).

### Откат изменений
Если что-то пошло не так:
```bash
# На сервере
cd ~/detailing_web/Detailing
git log --oneline -5  # Смотрим последние коммиты
git reset --hard COMMIT_HASH  # Откатываемся на нужный коммит
docker compose down
docker compose up -d
```

## 🎯 Альтернативные варианты

### Деплой только frontend или backend

Создайте отдельные workflow файлы:
- `.github/workflows/deploy-frontend.yml`
- `.github/workflows/deploy-backend.yml`

И измените команду сборки:
```yaml
# Только frontend
docker compose build --no-cache frontend
docker compose up -d frontend

# Только backend
docker compose build --no-cache backend
docker compose up -d backend
```

### Деплой без downtime (Blue-Green)

Для более сложной настройки без простоя можно использовать:
- Nginx reverse proxy с несколькими инстансами
- Docker Swarm или Kubernetes
- Traefik для автоматического переключения

## 🐛 Troubleshooting

### Ошибка: "Permission denied (publickey)"
- Проверьте, что публичный ключ добавлен в `~/.ssh/authorized_keys` на сервере
- Проверьте права: `chmod 600 ~/.ssh/authorized_keys`

### Ошибка: "Docker command not found"
- Убедитесь, что Docker установлен на сервере
- Проверьте, что пользователь имеет права на выполнение Docker команд

### Workflow не запускается
- Проверьте, что файл находится в `.github/workflows/`
- Проверьте синтаксис YAML
- Убедитесь, что push идет в ветку `production`

## 📚 Дополнительные ресурсы

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [SSH Action Documentation](https://github.com/appleboy/ssh-action)
- [Docker Compose Documentation](https://docs.docker.com/compose/)

---

**Готово!** Теперь каждый `git push origin production` автоматически обновит приложение на сервере! 🎉
