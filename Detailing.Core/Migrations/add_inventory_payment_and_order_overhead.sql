-- ========================================
-- Добавление типа оплаты к инвентарю и амортизации к заказам
-- ========================================

-- 1. Добавляем тип оплаты к инвентарю (для отслеживания с какого баланса списаны деньги)
ALTER TABLE inventory_items 
ADD COLUMN payment_type VARCHAR(50);

COMMENT ON COLUMN inventory_items.payment_type IS 'Тип оплаты при покупке расходника (BankTerminal, Cash, Card)';

-- 2. Добавляем амортизацию к заказам (дополнительная финансовая нагрузка)
ALTER TABLE orders 
ADD COLUMN overhead_amount NUMERIC(12, 2) DEFAULT 0;

COMMENT ON COLUMN orders.overhead_amount IS 'Дополнительная финансовая нагрузка (амортизация, доп. расходы)';

-- Проверяем результат
SELECT 
    id,
    name,
    cost_price,
    quantity,
    payment_type
FROM inventory_items
LIMIT 5;

SELECT 
    id,
    client_id,
    total_amount,
    overhead_amount,
    total_cost,
    profit,
    status
FROM orders
LIMIT 5;
