-- Change profit column from computed to regular column
-- This allows us to calculate profit including worker commissions

-- Step 1: Drop the view that depends on profit column
DROP VIEW IF EXISTS monthly_stats;

-- Step 2: Drop the computed profit column
ALTER TABLE orders DROP COLUMN IF EXISTS profit;

-- Step 3: Add profit as a regular numeric column with default value 0
ALTER TABLE orders 
ADD COLUMN profit NUMERIC(12,2) DEFAULT 0;

-- Step 4: Update existing orders to calculate profit (without worker commissions for now)
UPDATE orders 
SET profit = COALESCE(total_amount, 0) - COALESCE(total_cost, 0);

-- Step 5: Recreate the monthly_stats view
CREATE OR REPLACE VIEW monthly_stats AS
SELECT 
    DATE_TRUNC('month', order_date) AS month,
    COUNT(*) AS total_orders,
    SUM(total_amount) AS total_revenue,
    SUM(total_cost) AS total_costs,
    SUM(profit) AS total_profit
FROM orders
WHERE status = 'Done'
GROUP BY DATE_TRUNC('month', order_date)
ORDER BY month DESC;
