-- Add commission_percent column to users table
ALTER TABLE users 
ADD COLUMN commission_percent NUMERIC(5,2) DEFAULT 0;

-- Update existing users to have 0% commission by default
UPDATE users 
SET commission_percent = 0 
WHERE commission_percent IS NULL;
