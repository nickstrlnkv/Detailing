# Оставшиеся шаги реализации

## ✅ Что уже готово:

1. **SQL миграция** - выполнена
2. **Backend entities и DTOs** - готовы
3. **API endpoints** - работают
4. **Frontend типы** - обновлены
5. **Модальное окно оценки** - реализовано на странице Orders

## 📋 Что нужно доделать:

### 1. Обновить страницу Expenses (История транзакций)

**Файл:** `Detailing.Frontend/src/pages/Expenses.tsx`

**Изменение:** В столбце "Сотрудник" отображать имя в скобках

**Текущий код (строка ~297-299):**
```tsx
<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
  {transaction.username || '-'}
</td>
```

**Новый код:**
```tsx
<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
  {transaction.username ? 
    `${transaction.username}${transaction.name ? ` (${transaction.name})` : ''}` 
    : '-'}
</td>
```

**Также нужно обновить тип `BalanceTransaction` в `api.ts`:**
```typescript
export interface BalanceTransaction {
  id: number;
  balanceId: number;
  paymentType: string;
  amount: number;
  transactionType: string;
  description?: string;
  userId?: number;
  username?: string;
  name?: string;  // <-- Добавить это поле
  orderId?: number;
  createdAt: string;
}
```

### 2. Обновить страницу Reports (Детальная статистика работников)

**Файл:** `Detailing.Frontend/src/pages/Reports.tsx`

**Найти таблицу "Детальная статистика работников" и обновить отображение имени:**

**Текущий код:**
```tsx
<td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
  {worker.username}
</td>
```

**Новый код:**
```tsx
<td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
  {worker.username}{worker.name ? ` (${worker.name})` : ''}
</td>
```

### 3. Обновить backend DTO для транзакций

**Файл:** `Detailing.Core/DTOs/Balance/BalanceTransactionDto.cs`

**Добавить поле Name:**
```csharp
public class BalanceTransactionDto
{
    public int Id { get; set; }
    public int BalanceId { get; set; }
    public string PaymentType { get; set; } = null!;
    public decimal Amount { get; set; }
    public string TransactionType { get; set; } = null!;
    public string? Description { get; set; }
    public int? UserId { get; set; }
    public string? Username { get; set; }
    public string? Name { get; set; }  // <-- Добавить
    public int? OrderId { get; set; }
    public DateTime CreatedAt { get; set; }
}
```

### 4. Обновить BalanceService для включения Name

**Файл:** `Detailing.Core/Services/BalanceService.cs`

**Найти метод `GetTransactionsAsync` и обновить маппинг:**

**Добавить в Select:**
```csharp
.Select(t => new BalanceTransactionDto
{
    // ... существующие поля
    Username = t.User != null ? t.User.Username : null,
    Name = t.User != null ? t.User.Name : null,  // <-- Добавить
    // ... остальные поля
})
```

### 5. Добавить отображение оценок в профиле пользователя

**Создать новый компонент или обновить существующий профиль пользователя:**

```tsx
// Получить оценки работника
const { data: ratings = [] } = useQuery({
  queryKey: ['workerRatings', userId],
  queryFn: () => apiService.getWorkerRatings(userId),
});

// Получить среднюю оценку
const { data: averageData } = useQuery({
  queryKey: ['workerAverageRating', userId],
  queryFn: () => apiService.getWorkerAverageRating(userId),
});

// Отобразить
<div className="mb-4">
  <h3 className="text-lg font-semibold">Оценки</h3>
  <div className="flex items-center space-x-2">
    <span className="text-2xl">⭐</span>
    <span className="text-xl font-bold">
      {averageData?.averageRating.toFixed(1) || '0.0'}
    </span>
    <span className="text-gray-500">
      ({ratings.length} оценок)
    </span>
  </div>
</div>

<div className="space-y-2">
  {ratings.map(rating => (
    <div key={rating.id} className="p-3 border rounded">
      <div className="flex items-center justify-between">
        <span>Заказ #{rating.orderId}</span>
        <span>{'⭐'.repeat(rating.rating)}</span>
      </div>
      {rating.comment && (
        <p className="text-sm text-gray-600 mt-1">{rating.comment}</p>
      )}
      <p className="text-xs text-gray-400 mt-1">
        {format(new Date(rating.createdAt), 'dd.MM.yyyy')}
      </p>
    </div>
  ))}
</div>
```

## 🧪 Тестирование

1. **Выполните миграцию SQL**
2. **Запустите backend и frontend**
3. **Проверьте:**
   - Создание заказа с работниками
   - Изменение статуса на "Выполнен"
   - Добавление расходников
   - Открытие модального окна оценки
   - Сохранение оценок
   - Отображение имен на странице Expenses
   - Отображение имен на странице Reports
   - Просмотр оценок в профиле работника

## 📝 Примечания

- Все изменения обратно совместимы
- Поля `name` и оценки опциональны
- Если имя не указано, отображается только username
- Оценки можно поставить только один раз
