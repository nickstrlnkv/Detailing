-- Check if client_vehicles table exists
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'client_vehicles'
) AS client_vehicles_exists;

-- Check if vehicle_id column exists in orders table
SELECT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'orders' 
    AND column_name = 'vehicle_id'
) AS vehicle_id_column_exists;

-- Count records in client_vehicles table (if exists)
SELECT COUNT(*) as vehicle_count FROM client_vehicles;

-- Show sample data from client_vehicles (if exists)
SELECT * FROM client_vehicles LIMIT 5;
