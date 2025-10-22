-- ========================================
-- Добавление типа оплаты и комиссии эквайринга к заказам
-- ========================================

-- Добавляем колонки для типа оплаты и комиссии эквайринга
ALTER TABLE orders 
ADD COLUMN payment_type VARCHAR(50),
ADD COLUMN acquiring_fee NUMERIC(12, 2) DEFAULT 0;

-- Комментарии к колонкам
COMMENT ON COLUMN orders.payment_type IS 'Тип оплаты заказа (BankTerminal, Cash, Card)';
COMMENT ON COLUMN orders.acquiring_fee IS 'Комиссия эквайринга, удержанная с заказа';

-- Проверяем результат
SELECT 
    id,
    client_id,
    total_amount,
    total_cost,
    profit,
    payment_type,
    acquiring_fee,
    status,
    order_date
FROM orders
LIMIT 5;
