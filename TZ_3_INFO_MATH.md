# 3. Информационное и математическое обеспечение

## 3.1. Информационное обеспечение

### Входная информация
| Данные | Тип | Источник | Примечание |
| --- | --- | --- | --- |
| Учетные данные (логин/пароль) | текст | UI | для авторизации |
| Клиенты (ФИО, телефон, источник) | текст | UI | создание/редактирование |
| Автомобили (марка, модель, цвет, номер) | текст | UI | привязаны к клиенту |
| Услуги и цены | текст/число | UI | справочник услуг |
| Заказы (статус, услуги, сотрудники, тип оплаты) | смешанный | UI | формирование заказа |
| Расходники (название, количество, цена, единица) | смешанный | UI | склад |
| Финансовые операции (выплаты, списания) | число/текст | UI | баланс |
| Оценки работников | число/текст | UI | 1–5, комментарий |

### Выходная информация
| Результат | Формат | Получатель |
| --- | --- | --- |
| Списки клиентов/услуг/заказов | таблицы UI | админ/менеджер |
| Финансовая история и балансы | таблицы UI | бухгалтер/владелец |
| Отчеты по выручке/прибыли | графики/таблицы | владелец |
| Статистика работников | таблицы/карточки | владелец/админ |
| Экспорт отчетов | CSV | пользователь |

### Форматы данных
- **Обмен:** JSON (REST API).
- **Файлы:** CSV (экспорт отчетов на стороне UI).
- **Хранилище:** PostgreSQL (таблицы + представления).

### Структура данных и базы данных

> Основные таблицы системы (сокращенно):

**users**
- id (PK), username, name, password_hash, role, commission_percent, balance, created_at

**clients**
- id (PK), name, phone_number, car_manufacturer, car_model, car_color, vehicle_registration_plate, source, created_at

**client_vehicles**
- id (PK), client_id (FK), car_manufacturer, car_model, car_color, vehicle_registration_plate, is_primary, created_at

**services**
- id (PK), name, base_price, created_at

**orders**
- id (PK), client_id (FK), vehicle_id (FK, nullable), order_date, total_amount, total_cost, profit, payment_type, acquiring_fee, overhead_amount, manual_consumables_cost, status, completed_at

**orderservices**
- id (PK), order_id (FK), service_id (FK), custom_price

**orderworkers**
- id (PK), order_id (FK), user_id (FK), commission_percent, earned_amount, payment_type, fixed_amount

**inventory_items**
- id (PK), name, quantity, unit, cost_price, payment_type, created_at

**orderinventoryusage**
- id (PK), order_id (FK), inventory_item_id (FK), quantity_used

**balance**
- id (PK), payment_type, amount, acquiring_fee_percent, updated_at

**balance_transaction**
- id (PK), balance_id (FK), payment_type, amount, transaction_type, description, user_id (FK, nullable), order_id (FK, nullable), created_at

**worker_ratings**
- id (PK), order_id (FK), worker_id (FK), rating, comment, created_at

**notifications**
- id (PK), user_id (FK), order_id (FK, nullable), title, message, is_read, created_at

**Представления (views):** monthly_stats, monthly_inventory_usage, top_services, top_workers.

### Классификаторы и справочники
- **PaymentType:** BankTerminal / Cash / Card.
- **OrderStatus:** Created / InGarage / InProgress / Done / Taken.
- **UnitType:** Piece, Milliliters, Liter, Gram, Kilogram, Meter, Set.
- **ClientSource:** Instagram, Telegram, VK, TwoGIS, YandexMaps, Avito, Friend, Other.

### Организация информационных потоков (DFD)

**Контекстный уровень (уровень 0):**
```mermaid
flowchart LR
    U[Пользователь] -->|Данные: клиенты, услуги, заказы| S[Система управления детейлинг‑центром]
    S -->|Отчеты, статистика, балансы| U
    S -->|Данные| DB[(PostgreSQL)]
    DB -->|Запросы/результаты| S
```

**Декомпозиция (уровень 1):**
```mermaid
flowchart TB
    U[Пользователь]
    DB[(PostgreSQL)]

    P1[Управление заказами]
    P2[Склад и расходники]
    P3[Финансы и баланс]
    P4[Отчеты и аналитика]

    U --> P1 --> DB
    U --> P2 --> DB
    U --> P3 --> DB
    P4 --> DB
    P4 --> U
```

## 3.2. Математическое обеспечение

### 3.2.1. Математическая постановка задачи

**Содержательная постановка:**
нужно вычислять финансовые показатели по каждому заказу и по периоду: сумму заказа, себестоимость, прибыль, комиссию работникам и итоговые балансы.

**Формальная постановка (для заказа):**
- `SumServices = Σ price_i`
- `TotalAmount = SumServices + OverheadAmount`
- `GrossProfit = TotalAmount − TotalCost − AcquiringFee`
- `WorkerCommission = GrossProfit × (CommissionPercent / 100)` или `FixedAmount`
- `NetProfit = GrossProfit − Σ WorkerCommission`
- `BalanceIncome = TotalAmount − AcquiringFee`

### 3.2.2. Анализ алгоритмов и методов
- **Агрегирование и группировки** для отчетов (выручка, прибыль, количество заказов, статистика услуг/работников).
- **Расчет комиссий** на основе процента или фиксированной суммы.
- **Формирование временных рядов** для динамики выручки/прибыли.

### 3.2.3. Применение выбранных алгоритмов

**Основные алгоритмы:**
1. **Расчет заказа**
   - вход: услуги, расходники, амортизация, работники;
   - результат: сумма, себестоимость, прибыль, начисления сотрудникам.
   - сложность: `O(n_services + n_inventory + n_workers)`.

2. **Расчет зарплат**
   - перебор работников с балансом > 0 и списание из выбранных счетов;
   - сложность: `O(n_workers + n_sources)`.

3. **Отчеты**
   - группировка по заказам/услугам/работникам за период;
   - сложность: `O(n_orders)` в рамках SQL‑агрегатов.

**Псевдокод (расчет заказа):**
```text
sumServices = Σ service.custom_price
orderAmount = sumServices + overhead
acquiringFee = orderAmount * acquiringPercent
grossProfit = orderAmount - totalCost - acquiringFee
for worker in workers:
    if worker.paymentType == Percent:
        workerEarned = grossProfit * (worker.percent / 100)
    else:
        workerEarned = worker.fixedAmount
netProfit = grossProfit - Σ workerEarned
```
