-- Add completed_at column to orders table
-- This column stores the timestamp when order status is set to 'Done'

DO $$ 
BEGIN
    -- Add the column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'orders' 
        AND column_name = 'completed_at'
    ) THEN
        ALTER TABLE orders 
        ADD COLUMN completed_at TIMESTAMP WITHOUT TIME ZONE;
        
        RAISE NOTICE 'Column completed_at added to orders table';
    ELSE
        RAISE NOTICE 'Column completed_at already exists in orders table';
    END IF;
    
    -- Create index for better query performance
    IF NOT EXISTS (
        SELECT 1
        FROM pg_indexes
        WHERE indexname = 'idx_orders_completed_at'
    ) THEN
        CREATE INDEX idx_orders_completed_at ON orders(completed_at);
        RAISE NOTICE 'Index idx_orders_completed_at created';
    ELSE
        RAISE NOTICE 'Index idx_orders_completed_at already exists';
    END IF;
    
    -- Update existing orders with status 'Done' to set completed_at = order_date
    -- This is a one-time migration for existing data
    UPDATE orders 
    SET completed_at = order_date 
    WHERE status = 'Done' 
    AND completed_at IS NULL;
    
    RAISE NOTICE 'Migration completed: completed_at column added to orders table';
END $$;
