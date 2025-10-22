-- ========================================
-- Инициализация балансов для детейлинг-центра
-- ========================================
-- Этот скрипт создает три счета для разных типов оплаты
-- Выполните его в pgAdmin после создания таблицы balance

-- Удаляем существующие записи (если есть)
DELETE FROM balance;

-- Создаем три счета для разных типов оплаты
-- 1. BankTerminal - Банковский терминал (синий)
-- 2. Cash - Наличные (зеленый)
-- 3. Card - Карта (фиолетовый)
INSERT INTO balance (payment_type, amount, updated_at) VALUES
    ('BankTerminal', 0, NOW()),
    ('Cash', 0, NOW()),
    ('Card', 0, NOW());

-- Проверяем результат
SELECT 
    id,
    payment_type as "Тип оплаты",
    amount as "Сумма",
    updated_at as "Обновлено"
FROM balance
ORDER BY id;

-- Для тестирования можно добавить начальные суммы:
-- UPDATE balance SET amount = 50000 WHERE payment_type = 'BankTerminal';
-- UPDATE balance SET amount = 30000 WHERE payment_type = 'Cash';
-- UPDATE balance SET amount = 20000 WHERE payment_type = 'Card';
