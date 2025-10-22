-- ========================================
-- Добавление процента эквайринга к балансам
-- ========================================

-- Добавляем колонку для процента эквайринга
ALTER TABLE balance 
ADD COLUMN acquiring_fee_percent NUMERIC(5, 2) DEFAULT 0 NOT NULL;

-- Устанавливаем стандартные проценты эквайринга для каждого типа
-- BankTerminal - обычно 1.5-2%
-- Card - обычно 2-3%
-- Cash - 0% (наличные без комиссии)
UPDATE balance SET acquiring_fee_percent = 2.0 WHERE payment_type = 'BankTerminal';
UPDATE balance SET acquiring_fee_percent = 2.5 WHERE payment_type = 'Card';
UPDATE balance SET acquiring_fee_percent = 0.0 WHERE payment_type = 'Cash';

-- Проверяем результат
SELECT 
    id,
    payment_type as "Тип оплаты",
    amount as "Сумма",
    acquiring_fee_percent as "% Эквайринга",
    updated_at as "Обновлено"
FROM balance
ORDER BY id;
