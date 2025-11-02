-- Add commission_percent column to users table (idempotent)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'commission_percent'
    ) THEN
        ALTER TABLE users ADD COLUMN commission_percent NUMERIC(5,2) DEFAULT 0;
    END IF;
END $$;

-- Update existing users to have 0% commission by default
UPDATE users 
SET commission_percent = 0 
WHERE commission_percent IS NULL;
