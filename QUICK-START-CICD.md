# 🚀 Быстрый старт CI/CD

## Что нужно сделать (5 минут)

### 1. Создать SSH ключ
```bash
ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/github_actions_key -N ""
```

### 2. Скопировать публичный ключ на сервер
```bash
# Показать публичный ключ
cat ~/.ssh/github_actions_key.pub

# На сервере добавить его в authorized_keys
ssh root@ваш_сервер
echo "ВСТАВИТЬ_ПУБЛИЧНЫЙ_КЛЮЧ" >> ~/.ssh/authorized_keys
```

### 3. Добавить секреты в GitHub

Перейти: **GitHub → Settings → Secrets and variables → Actions → New repository secret**

Добавить 4 секрета:

| Name | Value | Пример |
|------|-------|--------|
| `SERVER_HOST` | IP или домен сервера | `123.45.67.89` |
| `SERVER_USER` | Пользователь SSH | `root` |
| `SERVER_PORT` | Порт SSH | `22` |
| `SERVER_SSH_KEY` | Приватный ключ | Весь текст из `~/.ssh/github_actions_key` |

### 4. Закоммитить и запушить
```bash
git add .github/
git add CI-CD-SETUP.md QUICK-START-CICD.md
git commit -m "Add CI/CD workflow"
git push origin production
```

### 5. Проверить деплой
Перейти: **GitHub → Actions** и посмотреть статус

---

## 🎯 Как использовать

После настройки просто делайте:
```bash
git add .
git commit -m "Your changes"
git push origin production
```

И приложение автоматически обновится на сервере! ✨

---

## 📁 Какой workflow использовать?

### Вариант 1: Простой (рекомендуется для начала)
Файл: `.github/workflows/deploy-production.yml`
- Всегда пересобирает все контейнеры
- Проще, надежнее
- Деплой ~2-3 минуты

### Вариант 2: Оптимизированный
Файл: `.github/workflows/deploy-production-optimized.yml`
- Пересобирает только измененные части
- Быстрее (если изменения только в frontend или backend)
- Деплой ~1-2 минуты

**Выберите один** и удалите/отключите другой!

---

## ⚠️ Важно

### Путь к проекту на сервере
Если путь отличается от `~/detailing_web/Detailing`, измените в workflow:
```yaml
script: |
  cd ~/ВАШ_ПУТЬ/Detailing  # <-- Здесь
```

### Локальные файлы на сервере
Если есть файлы, которые нужно сохранить на сервере (например, кастомный `docker-compose.yml`), workflow автоматически делает `git stash` перед обновлением.

---

## 🐛 Если что-то не работает

### Проверить логи на сервере
```bash
ssh root@ваш_сервер
cd ~/detailing_web/Detailing
docker compose logs --tail=100
```

### Проверить статус контейнеров
```bash
docker compose ps
```

### Откатить изменения
```bash
git log --oneline -5
git reset --hard COMMIT_HASH
docker compose down && docker compose up -d
```

---

## 📚 Подробная документация

Смотрите `CI-CD-SETUP.md` для детальных инструкций и troubleshooting.
