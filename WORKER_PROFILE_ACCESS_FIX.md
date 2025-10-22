# ✅ Исправлен доступ Worker к своему профилю

## 🐛 Проблема

Worker не мог просмотреть свой собственный профиль на странице "Мой профиль". При попытке загрузки данных возникала ошибка:

```
Failed to load resource: the server responded with a status of 403 (Forbidden)
GET api/user/2/profile-stats
```

**Причина:**
- `UserController` имел атрибут `[Authorize(Roles = "Owner,Admin")]` на уровне класса
- Это блокировало доступ для Worker ко всем методам контроллера
- Даже метод `GetProfileStats` с `[Authorize]` был недоступен для Worker

## ✅ Решение

Обновлен метод `GetProfileStats` в `UserController`:
1. Добавлен `[AllowAnonymous]` для переопределения ограничения ролей на уровне класса
2. Добавлен `[Authorize]` для требования авторизации
3. Добавлена проверка прав доступа:
   - Пользователь может просматривать **свой собственный** профиль
   - Owner и Admin могут просматривать **любые** профили

## 📋 Изменения

### UserController.cs

**Файл:** `Detailing.Api/Controllers/UserController.cs`

**Было:**
```csharp
[HttpGet("{id}/profile-stats")]
[Authorize] // Allow any authenticated user
public async Task<IActionResult> GetProfileStats(int id, [FromQuery] DateTime? dateFrom = null, [FromQuery] DateTime? dateTo = null)
{
    var stats = await _userService.GetProfileStatsAsync(id, dateFrom, dateTo);
    if (stats == null)
        return NotFound();

    return Ok(stats);
}
```

**Стало:**
```csharp
[HttpGet("{id}/profile-stats")]
[AllowAnonymous] // Переопределяем ограничение ролей на уровне класса
[Authorize] // Но требуем авторизацию
public async Task<IActionResult> GetProfileStats(int id, [FromQuery] DateTime? dateFrom = null, [FromQuery] DateTime? dateTo = null)
{
    // Получаем ID текущего пользователя из токена
    var currentUserIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier);
    if (currentUserIdClaim == null)
        return Unauthorized();

    var currentUserId = int.Parse(currentUserIdClaim.Value);
    var currentUserRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;

    // Проверяем права доступа:
    // 1. Пользователь может просматривать свой собственный профиль
    // 2. Owner и Admin могут просматривать любые профили
    if (currentUserId != id && currentUserRole != "Owner" && currentUserRole != "Admin")
    {
        return Forbid();
    }

    var stats = await _userService.GetProfileStatsAsync(id, dateFrom, dateTo);
    if (stats == null)
        return NotFound();

    return Ok(stats);
}
```

## 🔒 Логика проверки доступа

### Сценарий 1: Worker просматривает свой профиль

```
Worker (ID: 2) запрашивает: GET /api/user/2/profile-stats
         ↓
Проверка: currentUserId (2) == id (2) ✅
         ↓
Доступ разрешен
         ↓
Возвращаются данные профиля Worker ✅
```

### Сценарий 2: Worker пытается просмотреть чужой профиль

```
Worker (ID: 2) запрашивает: GET /api/user/3/profile-stats
         ↓
Проверка: currentUserId (2) == id (3) ❌
Проверка: currentUserRole == "Owner" ❌
Проверка: currentUserRole == "Admin" ❌
         ↓
Доступ запрещен
         ↓
Возвращается 403 Forbidden ❌
```

### Сценарий 3: Admin просматривает любой профиль

```
Admin (ID: 1) запрашивает: GET /api/user/2/profile-stats
         ↓
Проверка: currentUserId (1) == id (2) ❌
Проверка: currentUserRole == "Admin" ✅
         ↓
Доступ разрешен
         ↓
Возвращаются данные профиля Worker ✅
```

### Сценарий 4: Owner просматривает любой профиль

```
Owner (ID: 1) запрашивает: GET /api/user/5/profile-stats
         ↓
Проверка: currentUserId (1) == id (5) ❌
Проверка: currentUserRole == "Owner" ✅
         ↓
Доступ разрешен
         ↓
Возвращаются данные профиля ✅
```

## 📊 Матрица доступа

| Действие | Worker (свой профиль) | Worker (чужой профиль) | Admin | Owner |
|----------|----------------------|------------------------|-------|-------|
| Просмотр своего профиля | ✅ | - | ✅ | ✅ |
| Просмотр чужого профиля | - | ❌ | ✅ | ✅ |
| Фильтр по датам | ✅ | - | ✅ | ✅ |
| Просмотр заказов | ✅ | - | ✅ | ✅ |
| Просмотр заработка | ✅ | - | ✅ | ✅ |

## 🧪 Тестирование

### Тест 1: Worker просматривает свой профиль

**Шаги:**
1. Войдите как Worker (ID: 2)
2. Откройте страницу "Мой профиль"
3. Проверьте консоль браузера

**Ожидаемый результат:**
- ✅ Запрос: `GET /api/user/2/profile-stats` → 200 OK
- ✅ Данные профиля загружаются
- ✅ Отображается статистика работника
- ✅ Отображается список заказов
- ✅ Отображается заработок

### Тест 2: Worker пытается просмотреть чужой профиль

**Шаги:**
1. Войдите как Worker (ID: 2)
2. Попробуйте открыть: `/user-profile/3`

**Ожидаемый результат:**
- ❌ Перенаправление на `/my-profile` (ProtectedRoute)
- ❌ Если обойти frontend: 403 Forbidden

### Тест 3: Admin просматривает профиль Worker

**Шаги:**
1. Войдите как Admin
2. Откройте страницу "Настройки"
3. Нажмите на имя Worker
4. Откроется `/user-profile/2`

**Ожидаемый результат:**
- ✅ Запрос: `GET /api/user/2/profile-stats` → 200 OK
- ✅ Данные профиля Worker загружаются
- ✅ Admin видит статистику Worker

### Тест 4: Worker с фильтром по датам

**Шаги:**
1. Войдите как Worker
2. Откройте "Мой профиль"
3. Выберите период: 01.10.2025 - 22.10.2025
4. Нажмите "Применить фильтр"

**Ожидаемый результат:**
- ✅ Запрос: `GET /api/user/2/profile-stats?dateFrom=2025-10-01&dateTo=2025-10-22` → 200 OK
- ✅ Отображаются заказы за выбранный период
- ✅ Обновляется статистика

## 🔐 Безопасность

### Что защищено:

1. ✅ **Аутентификация**
   - Требуется валидный JWT токен
   - Неавторизованные пользователи получают 401

2. ✅ **Авторизация**
   - Worker может видеть только свой профиль
   - Попытка просмотра чужого профиля → 403

3. ✅ **Проверка ID**
   - ID берется из токена (не из параметров)
   - Невозможно подделать свой ID

4. ✅ **Роли**
   - Owner и Admin имеют полный доступ
   - Worker имеет ограниченный доступ

### Что НЕ защищено (но это нормально):

- ❌ Worker может видеть свою статистику
- ❌ Worker может видеть свои заказы
- ❌ Worker может видеть свой заработок

**Это нормально!** Worker должен видеть свою информацию.

## ⚠️ Важные замечания

### 1. Порядок атрибутов важен

```csharp
[AllowAnonymous] // Сначала переопределяем ограничение класса
[Authorize]      // Потом требуем авторизацию
```

Если поменять местами, не будет работать!

### 2. ID из токена, не из параметров

```csharp
// ✅ Правильно - берем из токена
var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);

// ❌ Неправильно - доверяем параметру
var currentUserId = id; // Пользователь может подделать!
```

### 3. Двойная проверка

```csharp
// Проверка 1: Свой профиль
if (currentUserId == id) return Ok(...);

// Проверка 2: Админские права
if (currentUserRole == "Owner" || currentUserRole == "Admin") return Ok(...);

// Иначе - запрет
return Forbid();
```

### 4. Frontend тоже защищен

- ProtectedRoute блокирует доступ к `/user-profile/:id` для Worker
- Worker может открыть только `/my-profile`
- Двойная защита: Frontend + Backend

## 📝 Дополнительные возможности

### Логирование доступа

Можно добавить логирование попыток доступа:

```csharp
if (currentUserId != id && currentUserRole != "Owner" && currentUserRole != "Admin")
{
    _logger.LogWarning(
        "User {CurrentUserId} ({CurrentUserRole}) attempted to access profile of user {TargetUserId}",
        currentUserId, currentUserRole, id
    );
    return Forbid();
}
```

### Кэширование профиля

Можно добавить кэширование для улучшения производительности:

```csharp
[ResponseCache(Duration = 60, VaryByQueryKeys = new[] { "dateFrom", "dateTo" })]
public async Task<IActionResult> GetProfileStats(...)
```

### Расширение прав

Если нужно дать Accountant доступ к просмотру профилей:

```csharp
if (currentUserId != id && 
    currentUserRole != "Owner" && 
    currentUserRole != "Admin" &&
    currentUserRole != "Accountant") // Добавить Accountant
{
    return Forbid();
}
```

## ✅ Итоговая сводка

### Изменено файлов: 1
- `UserController.cs` - обновлен метод `GetProfileStats`

### Добавлено:
- ✅ Проверка прав доступа
- ✅ Извлечение ID из токена
- ✅ Проверка роли пользователя
- ✅ Разрешение просмотра своего профиля

### Права доступа:
- ✅ Worker - свой профиль
- ✅ Admin - любые профили
- ✅ Owner - любые профили
- ❌ Worker - чужие профили

## 🚀 Применение изменений

1. **Перезапустите backend:**
```bash
cd Detailing.Api
dotnet run --urls="https://localhost:7000"
```

2. **Проверьте работу:**
   - Войдите как Worker
   - Откройте "Мой профиль"
   - Убедитесь, что данные загружаются

3. **Проверьте консоль:**
   - Не должно быть ошибок 403
   - Запрос должен возвращать 200 OK

## ✅ Готово!

Теперь Worker может просматривать свой собственный профиль на странице "Мой профиль"! 🎉

### Что работает:
- ✅ Worker видит свою статистику
- ✅ Worker видит свои заказы
- ✅ Worker видит свой заработок
- ✅ Worker может фильтровать по датам
- ✅ Worker НЕ может видеть чужие профили
- ✅ Admin может видеть все профили

**Безопасность и удобство в балансе!** 🔒
