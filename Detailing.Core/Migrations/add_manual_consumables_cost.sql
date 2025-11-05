-- Migration: Add manual_consumables_cost to orders table
-- Description: Adds a field to allow manual adjustment of consumables cost
-- Date: 2025-11-04

-- Add manual_consumables_cost column to orders table
ALTER TABLE orders
ADD COLUMN manual_consumables_cost DECIMAL(10, 2) DEFAULT 0;

-- Add comment to explain the column
COMMENT ON COLUMN orders.manual_consumables_cost IS 'Дополнительная сумма расходников, добавленная вручную';
