-- Create notifications table
-- This table stores notifications for workers about order assignments

DO $$ 
BEGIN
    -- Create notifications table if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.tables 
        WHERE table_name = 'notifications'
    ) THEN
        CREATE TABLE notifications (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            order_id INTEGER,
            title VARCHAR(255) NOT NULL,
            message TEXT NOT NULL,
            is_read BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
            CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) 
                REFERENCES users(id) ON DELETE CASCADE,
            CONSTRAINT fk_notifications_order FOREIGN KEY (order_id) 
                REFERENCES orders(id) ON DELETE SET NULL
        );
        
        -- Create indexes for better query performance
        CREATE INDEX idx_notifications_user_id ON notifications(user_id);
        CREATE INDEX idx_notifications_order_id ON notifications(order_id);
        CREATE INDEX idx_notifications_is_read ON notifications(is_read);
        CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
        
        RAISE NOTICE 'Table notifications created successfully';
    ELSE
        RAISE NOTICE 'Table notifications already exists';
    END IF;
END $$;
