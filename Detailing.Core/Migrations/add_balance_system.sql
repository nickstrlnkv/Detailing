-- Add balance column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS balance NUMERIC(12, 2) DEFAULT 0;

-- Create Balance table
CREATE TABLE IF NOT EXISTS balance (
    id SERIAL PRIMARY KEY,
    payment_type VARCHAR(50) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Create BalanceTransaction table
CREATE TABLE IF NOT EXISTS balance_transaction (
    id SERIAL PRIMARY KEY,
    balance_id INTEGER NOT NULL REFERENCES balance(id) ON DELETE CASCADE,
    payment_type VARCHAR(50) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    transaction_type VARCHAR(50) NOT NULL, -- 'Income', 'Expense', 'SalaryPayment'
    description TEXT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_balance_transaction_balance_id ON balance_transaction(balance_id);
CREATE INDEX IF NOT EXISTS idx_balance_transaction_user_id ON balance_transaction(user_id);
CREATE INDEX IF NOT EXISTS idx_balance_transaction_order_id ON balance_transaction(order_id);
CREATE INDEX IF NOT EXISTS idx_balance_transaction_created_at ON balance_transaction(created_at);

-- Initialize balance records for each payment type
INSERT INTO balance (payment_type, amount) 
VALUES 
    ('BankTerminal', 0),
    ('Cash', 0),
    ('Card', 0)
ON CONFLICT DO NOTHING;

-- Add comment to balance column in users table
COMMENT ON COLUMN users.balance IS 'Employee balance for salary tracking';
COMMENT ON TABLE balance IS 'Detailing center balance by payment type';
COMMENT ON TABLE balance_transaction IS 'Transaction history for balance changes';
