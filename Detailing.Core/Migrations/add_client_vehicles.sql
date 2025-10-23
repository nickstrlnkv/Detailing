-- Migration: Add client_vehicles table
-- Description: Creates a new table to store multiple vehicles per client and adds vehicle_id to orders

-- Create client_vehicles table
CREATE TABLE IF NOT EXISTS client_vehicles (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL,
    car_manufacturer VARCHAR(100),
    car_model VARCHAR(100),
    car_color VARCHAR(50),
    vehicle_registration_plate VARCHAR(20),
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    CONSTRAINT client_vehicles_client_id_fkey FOREIGN KEY (client_id) 
        REFERENCES clients(id) ON DELETE CASCADE
);

-- Create index on client_id for better query performance
CREATE INDEX IF NOT EXISTS idx_client_vehicles_client_id ON client_vehicles(client_id);

-- Add vehicle_id column to orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS vehicle_id INTEGER;

-- Add foreign key constraint for vehicle_id
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'orders_vehicle_id_fkey'
    ) THEN
        ALTER TABLE orders 
        ADD CONSTRAINT orders_vehicle_id_fkey 
        FOREIGN KEY (vehicle_id) REFERENCES client_vehicles(id) ON DELETE SET NULL;
    END IF;
END $$;

-- Migrate existing client vehicle data to client_vehicles table
-- This creates a primary vehicle for each client that has vehicle information
INSERT INTO client_vehicles (client_id, car_manufacturer, car_model, car_color, vehicle_registration_plate, is_primary, created_at)
SELECT 
    id,
    car_manufacturer,
    car_model,
    car_color,
    vehicle_registration_plate,
    TRUE,
    created_at
FROM clients
WHERE car_manufacturer IS NOT NULL OR car_model IS NOT NULL OR vehicle_registration_plate IS NOT NULL
ON CONFLICT DO NOTHING;

-- Note: The columns in clients table (car_manufacturer, car_model, car_color, vehicle_registration_plate) 
-- are kept for backward compatibility and to represent the "primary" vehicle
-- They can be removed in a future migration if needed
