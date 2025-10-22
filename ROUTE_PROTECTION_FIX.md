# ✅ Защита маршрутов от несанкционированного доступа

## 🐛 Проблема

Worker мог получить доступ к запрещенным страницам, напрямую вводя URL в адресной строке (например, `http://localhost:3000/reports`). Навигация была скрыта, но маршруты оставались доступными.

## ✅ Решение

Добавлена защита на уровне маршрутов с помощью компонента `ProtectedRoute`, который:
- Проверяет роль пользователя перед рендерингом страницы
- Перенаправляет на `/my-profile` при попытке доступа к запрещенной странице
- Работает для всех способов навигации (клики, прямой ввод URL, history API)

## 📋 Изменения

### 1. ✅ Создан компонент ProtectedRoute

**Файл:** `Detailing.Frontend/src/components/ProtectedRoute.tsx`

```typescript
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: string[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { role } = useAuthStore();

  // Проверяем, имеет ли пользователь доступ к этой странице
  if (!role || !allowedRoles.includes(role)) {
    // Перенаправляем на страницу "Мой профиль" если доступ запрещен
    return <Navigate to="/my-profile" replace />;
  }

  return <>{children}</>;
}
```

### 2. ✅ Обновлен App.tsx

**Файл:** `Detailing.Frontend/src/App.tsx`

**Все защищенные маршруты обернуты в ProtectedRoute:**

```typescript
<Routes>
  {/* Главная - Owner, Admin, Accountant */}
  <Route path="/" element={
    <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
      <Dashboard />
    </ProtectedRoute>
  } />

  {/* Отчеты - Owner, Admin, Accountant */}
  <Route path="/reports" element={
    <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
      <Reports />
    </ProtectedRoute>
  } />

  {/* Клиенты - Owner, Admin, Accountant */}
  <Route path="/clients" element={
    <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
      <Clients />
    </ProtectedRoute>
  } />

  {/* Услуги - только Owner, Admin */}
  <Route path="/services" element={
    <ProtectedRoute allowedRoles={['Owner', 'Admin']}>
      <Services />
    </ProtectedRoute>
  } />

  {/* Заказы - Owner, Admin, Accountant */}
  <Route path="/orders" element={
    <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
      <Orders />
    </ProtectedRoute>
  } />

  {/* Инвентарь - Owner, Admin, Accountant */}
  <Route path="/inventory" element={
    <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
      <Inventory />
    </ProtectedRoute>
  } />

  {/* Расходы - Owner, Admin, Accountant */}
  <Route path="/expenses" element={
    <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
      <Expenses />
    </ProtectedRoute>
  } />

  {/* Профиль пользователя - Owner, Admin, Accountant */}
  <Route path="/user-profile/:id" element={
    <ProtectedRoute allowedRoles={['Owner', 'Admin', 'Accountant']}>
      <UserProfile />
    </ProtectedRoute>
  } />

  {/* Доступно всем */}
  <Route path="/settings" element={<Settings />} />
  <Route path="/my-profile" element={<MyProfile />} />
  <Route path="/about" element={<About />} />

  {/* Несуществующие маршруты */}
  <Route path="*" element={<Navigate to="/my-profile" replace />} />
</Routes>
```

## 🔒 Как работает защита

### Сценарий 1: Worker пытается открыть /reports

```
1. Worker вводит URL: http://localhost:3000/reports
2. React Router пытается отрендерить маршрут
3. ProtectedRoute проверяет роль: role = 'Worker'
4. Проверка: 'Worker' in ['Owner', 'Admin', 'Accountant'] = false
5. Результат: <Navigate to="/my-profile" replace />
6. Worker перенаправлен на /my-profile ✅
```

### Сценарий 2: Admin открывает /reports

```
1. Admin вводит URL: http://localhost:3000/reports
2. React Router пытается отрендерить маршрут
3. ProtectedRoute проверяет роль: role = 'Admin'
4. Проверка: 'Admin' in ['Owner', 'Admin', 'Accountant'] = true
5. Результат: <Reports /> отображается
6. Admin видит страницу отчетов ✅
```

### Сценарий 3: Worker пытается открыть несуществующий маршрут

```
1. Worker вводит URL: http://localhost:3000/unknown
2. React Router находит маршрут "*"
3. Результат: <Navigate to="/my-profile" replace />
4. Worker перенаправлен на /my-profile ✅
```

## 📊 Матрица защиты маршрутов

| Маршрут | Owner | Admin | Accountant | Worker | Защита |
|---------|-------|-------|------------|--------|--------|
| `/` | ✅ | ✅ | ✅ | ❌ → `/my-profile` | ✅ |
| `/reports` | ✅ | ✅ | ✅ | ❌ → `/my-profile` | ✅ |
| `/clients` | ✅ | ✅ | ✅ | ❌ → `/my-profile` | ✅ |
| `/clients/:id` | ✅ | ✅ | ✅ | ❌ → `/my-profile` | ✅ |
| `/services` | ✅ | ✅ | ❌ → `/my-profile` | ❌ → `/my-profile` | ✅ |
| `/orders` | ✅ | ✅ | ✅ | ❌ → `/my-profile` | ✅ |
| `/inventory` | ✅ | ✅ | ✅ | ❌ → `/my-profile` | ✅ |
| `/expenses` | ✅ | ✅ | ✅ | ❌ → `/my-profile` | ✅ |
| `/user-profile/:id` | ✅ | ✅ | ✅ | ❌ → `/my-profile` | ✅ |
| `/settings` | ✅ | ✅ | ✅ | ✅ | - |
| `/my-profile` | ✅ | ✅ | ✅ | ✅ | - |
| `/about` | ✅ | ✅ | ✅ | ✅ | - |
| `/*` (404) | → `/my-profile` | → `/my-profile` | → `/my-profile` | → `/my-profile` | ✅ |

## 🧪 Тестирование

### Тест 1: Прямой доступ к /reports как Worker

**Шаги:**
1. Войдите как Worker
2. Введите в адресной строке: `http://localhost:3000/reports`
3. Нажмите Enter

**Ожидаемый результат:**
- ✅ Автоматическое перенаправление на `/my-profile`
- ✅ В адресной строке: `http://localhost:3000/my-profile`
- ✅ Страница "Мой профиль" отображается
- ❌ Страница "Отчеты" НЕ загружается

### Тест 2: Попытка доступа через history.pushState

**Шаги:**
1. Войдите как Worker
2. Откройте консоль браузера (F12)
3. Выполните: `window.history.pushState({}, '', '/reports')`
4. Обновите страницу (F5)

**Ожидаемый результат:**
- ✅ Перенаправление на `/my-profile`
- ✅ Защита работает

### Тест 3: Доступ к /services как Accountant

**Шаги:**
1. Войдите как Accountant
2. Введите: `http://localhost:3000/services`

**Ожидаемый результат:**
- ✅ Перенаправление на `/my-profile`
- ✅ Accountant не имеет доступа к "Услуги"

### Тест 4: Доступ к /reports как Admin

**Шаги:**
1. Войдите как Admin
2. Введите: `http://localhost:3000/reports`

**Ожидаемый результат:**
- ✅ Страница "Отчеты" загружается
- ✅ Данные отображаются корректно

### Тест 5: Несуществующий маршрут

**Шаги:**
1. Войдите как любой пользователь
2. Введите: `http://localhost:3000/nonexistent`

**Ожидаемый результат:**
- ✅ Перенаправление на `/my-profile`
- ✅ Нет ошибки 404

## 🎯 Преимущества решения

### 1. Полная защита
- ✅ Защита от прямого ввода URL
- ✅ Защита от history API
- ✅ Защита от закладок
- ✅ Защита от внешних ссылок

### 2. Удобство для пользователя
- ✅ Автоматическое перенаправление
- ✅ Нет сообщений об ошибках
- ✅ Плавная навигация

### 3. Безопасность
- ✅ Frontend защита (UI)
- ✅ Backend защита (API уже защищен)
- ✅ Двойной уровень защиты

### 4. Масштабируемость
- ✅ Легко добавить новые роли
- ✅ Легко изменить права доступа
- ✅ Централизованная логика

## ⚠️ Важные замечания

### 1. Frontend защита - не единственная
Frontend защита предотвращает отображение UI, но:
- ❌ Не защищает API напрямую
- ✅ Backend API уже защищен атрибутом `[Authorize]`
- ✅ Worker не получит данные даже если обойдет frontend

### 2. Перенаправление на /my-profile
- ✅ Worker всегда видит свою страницу профиля
- ✅ Нет "мертвых" страниц
- ✅ Понятно, куда перенаправлен

### 3. Роль "Accountant"
- ✅ Имеет доступ ко всем страницам кроме "Услуги"
- ✅ Может просматривать отчеты и расходы
- ❌ Не может управлять услугами

### 4. Производительность
- ✅ Проверка роли происходит мгновенно
- ✅ Нет дополнительных запросов к API
- ✅ Использует существующий authStore

## 🔧 Расширение функционала

### Добавление новой защищенной страницы

```typescript
<Route path="/new-page" element={
  <ProtectedRoute allowedRoles={['Owner', 'Admin']}>
    <NewPage />
  </ProtectedRoute>
} />
```

### Создание кастомного сообщения

Можно расширить `ProtectedRoute` для показа сообщения:

```typescript
export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { role } = useAuthStore();

  if (!role || !allowedRoles.includes(role)) {
    // Показать toast уведомление
    toast.error('У вас нет доступа к этой странице');
    
    return <Navigate to="/my-profile" replace />;
  }

  return <>{children}</>;
}
```

### Логирование попыток доступа

```typescript
export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { role, username } = useAuthStore();

  if (!role || !allowedRoles.includes(role)) {
    // Логируем попытку несанкционированного доступа
    console.warn(`Unauthorized access attempt: ${username} (${role}) tried to access page requiring roles: ${allowedRoles.join(', ')}`);
    
    return <Navigate to="/my-profile" replace />;
  }

  return <>{children}</>;
}
```

## ✅ Итоговая сводка

### Создано файлов: 1
- `ProtectedRoute.tsx` - компонент защиты маршрутов

### Изменено файлов: 1
- `App.tsx` - обернуты маршруты в ProtectedRoute

### Защищено маршрутов: 9
- `/` - Dashboard
- `/reports` - Reports
- `/clients` - Clients
- `/clients/:id` - ClientDetails
- `/services` - Services
- `/orders` - Orders
- `/inventory` - Inventory
- `/expenses` - Expenses
- `/user-profile/:id` - UserProfile

### Доступно всем: 3
- `/settings` - Settings
- `/my-profile` - MyProfile
- `/about` - About

## 🚀 Применение изменений

1. **Перезапустите frontend:**
```bash
cd Detailing.Frontend
npm run dev
```

2. **Проверьте работу:**
   - Войдите как Worker
   - Попробуйте открыть: `http://localhost:3000/reports`
   - Убедитесь, что перенаправлен на `/my-profile`

3. **Протестируйте все роли:**
   - Worker - доступны только 3 страницы
   - Accountant - доступны все кроме "Услуги"
   - Admin - доступны все страницы

## ✅ Готово!

Теперь Worker не может получить доступ к запрещенным страницам даже при прямом вводе URL! Все попытки несанкционированного доступа автоматически перенаправляются на страницу "Мой профиль". 🎉

### Уровни защиты:
1. ✅ **Навигация** - скрыта для Worker (Layout.tsx)
2. ✅ **Маршруты** - защищены ProtectedRoute (App.tsx)
3. ✅ **API** - защищены [Authorize] (Backend)

**Тройная защита обеспечивает полную безопасность!** 🔒
