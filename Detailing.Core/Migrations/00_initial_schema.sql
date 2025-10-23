-- Initial Database Schema for Detailing Management System
-- This script creates all tables from scratch

-- Drop existing tables if they exist (in correct order due to foreign keys)
DROP TABLE IF EXISTS worker_ratings CASCADE;
DROP TABLE IF EXISTS balance_transaction CASCADE;
DROP TABLE IF EXISTS orderinventoryusage CASCADE;
DROP TABLE IF EXISTS orderservices CASCADE;
DROP TABLE IF EXISTS orderworkers CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS client_vehicles CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS inventory_items CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS balance CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Drop views if they exist
DROP VIEW IF EXISTS monthly_stats CASCADE;
DROP VIEW IF EXISTS top_services CASCADE;
DROP VIEW IF EXISTS top_workers CASCADE;
DROP VIEW IF EXISTS monthly_inventory_usage CASCADE;

-- Create users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100),
    role VARCHAR(50) NOT NULL,
    commission_percent NUMERIC(5, 2) DEFAULT 0,
    balance NUMERIC(12, 2) DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_username ON users(username);

-- Create clients table
CREATE TABLE clients (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    phone_number VARCHAR(30),
    car_manufacturer VARCHAR(100),
    car_model VARCHAR(100),
    car_color VARCHAR(50),
    vehicle_registration_plate VARCHAR(20),
    source VARCHAR(50),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_clients_phone ON clients(phone_number);
CREATE INDEX idx_clients_created_at ON clients(created_at);

-- Create client_vehicles table
CREATE TABLE client_vehicles (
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

CREATE INDEX idx_client_vehicles_client_id ON client_vehicles(client_id);

-- Create services table
CREATE TABLE services (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    base_price NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Create inventory_items table
CREATE TABLE inventory_items (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    quantity NUMERIC(10, 2) DEFAULT 0,
    unit VARCHAR(50),
    cost_price NUMERIC(10, 2) DEFAULT 0,
    payment_type VARCHAR(50),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Create orders table
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL,
    vehicle_id INTEGER,
    status VARCHAR(50) NOT NULL,
    total_amount NUMERIC(12, 2) DEFAULT 0,
    total_cost NUMERIC(12, 2) DEFAULT 0,
    profit NUMERIC(12, 2) DEFAULT 0,
    payment_type VARCHAR(50),
    acquiring_fee NUMERIC(12, 2),
    overhead_amount NUMERIC(12, 2),
    order_date TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    CONSTRAINT orders_client_id_fkey FOREIGN KEY (client_id) 
        REFERENCES clients(id) ON DELETE RESTRICT,
    CONSTRAINT orders_vehicle_id_fkey FOREIGN KEY (vehicle_id) 
        REFERENCES client_vehicles(id) ON DELETE SET NULL
);

CREATE INDEX idx_orders_client_id ON orders(client_id);
CREATE INDEX idx_orders_vehicle_id ON orders(vehicle_id);
CREATE INDEX idx_orders_order_date ON orders(order_date);
CREATE INDEX idx_orders_status ON orders(status);

-- Create orderservices table
CREATE TABLE orderservices (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL,
    service_id INTEGER NOT NULL,
    custom_price NUMERIC(10, 2),
    CONSTRAINT orderservices_order_id_fkey FOREIGN KEY (order_id) 
        REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT orderservices_service_id_fkey FOREIGN KEY (service_id) 
        REFERENCES services(id) ON DELETE RESTRICT
);

CREATE INDEX idx_orderservices_order_id ON orderservices(order_id);

-- Create orderworkers table
CREATE TABLE orderworkers (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    commission_percent NUMERIC(5, 2),
    earned_amount NUMERIC(10, 2) DEFAULT 0,
    CONSTRAINT orderworkers_order_id_fkey FOREIGN KEY (order_id) 
        REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT orderworkers_user_id_fkey FOREIGN KEY (user_id) 
        REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX idx_orderworkers_order_id ON orderworkers(order_id);
CREATE INDEX idx_orderworkers_user_id ON orderworkers(user_id);

-- Create orderinventoryusage table
CREATE TABLE orderinventoryusage (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL,
    inventory_item_id INTEGER NOT NULL,
    quantity_used NUMERIC(10, 2) NOT NULL,
    CONSTRAINT orderinventoryusage_order_id_fkey FOREIGN KEY (order_id) 
        REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT orderinventoryusage_inventory_item_id_fkey FOREIGN KEY (inventory_item_id) 
        REFERENCES inventory_items(id) ON DELETE RESTRICT
);

CREATE INDEX idx_orderinventoryusage_order_id ON orderinventoryusage(order_id);

-- Create balance table
CREATE TABLE balance (
    id SERIAL PRIMARY KEY,
    payment_type VARCHAR(50) NOT NULL UNIQUE,
    amount NUMERIC(12, 2) DEFAULT 0,
    acquiring_fee_percent NUMERIC(5, 2) DEFAULT 0,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Create balance_transaction table
CREATE TABLE balance_transaction (
    id SERIAL PRIMARY KEY,
    balance_id INTEGER NOT NULL,
    payment_type VARCHAR(50) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    transaction_type VARCHAR(50) NOT NULL,
    description TEXT,
    user_id INTEGER,
    order_id INTEGER,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    CONSTRAINT balance_transaction_balance_id_fkey FOREIGN KEY (balance_id) 
        REFERENCES balance(id) ON DELETE RESTRICT,
    CONSTRAINT balance_transaction_user_id_fkey FOREIGN KEY (user_id) 
        REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT balance_transaction_order_id_fkey FOREIGN KEY (order_id) 
        REFERENCES orders(id) ON DELETE SET NULL
);

CREATE INDEX idx_balance_transaction_balance_id ON balance_transaction(balance_id);
CREATE INDEX idx_balance_transaction_user_id ON balance_transaction(user_id);
CREATE INDEX idx_balance_transaction_order_id ON balance_transaction(order_id);
CREATE INDEX idx_balance_transaction_created_at ON balance_transaction(created_at);

-- Create worker_ratings table
CREATE TABLE worker_ratings (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL,
    worker_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    CONSTRAINT fk_worker_ratings_order FOREIGN KEY (order_id) 
        REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_worker_ratings_worker FOREIGN KEY (worker_id) 
        REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_worker_ratings_order_id ON worker_ratings(order_id);
CREATE INDEX idx_worker_ratings_worker_id ON worker_ratings(worker_id);

-- Create views
CREATE VIEW monthly_stats AS
SELECT 
    DATE_TRUNC('month', o.order_date) AS month,
    COUNT(o.id) AS total_orders,
    COUNT(DISTINCT o.client_id) AS unique_clients,
    COALESCE(SUM(o.total_amount), 0) AS total_revenue,
    COALESCE(SUM(o.total_cost), 0) AS total_cost,
    COALESCE(SUM(o.profit), 0) AS total_profit
FROM orders o
GROUP BY DATE_TRUNC('month', o.order_date)
ORDER BY month DESC;

CREATE VIEW top_services AS
SELECT 
    s.id AS service_id,
    s.name AS service_name,
    COUNT(os.id) AS times_used,
    COALESCE(SUM(os.custom_price), 0) AS total_revenue
FROM services s
LEFT JOIN orderservices os ON s.id = os.service_id
GROUP BY s.id, s.name
ORDER BY times_used DESC;

CREATE VIEW top_workers AS
SELECT 
    u.id AS user_id,
    u.username,
    u.role,
    COUNT(ow.id) AS orders_completed,
    COALESCE(SUM(ow.earned_amount), 0) AS total_earned
FROM users u
LEFT JOIN orderworkers ow ON u.id = ow.user_id
WHERE u.role IN ('Worker', 'Admin')
GROUP BY u.id, u.username, u.role
ORDER BY orders_completed DESC;

CREATE VIEW monthly_inventory_usage AS
SELECT 
    DATE_TRUNC('month', o.order_date) AS month,
    i.id AS inventory_item_id,
    i.name AS inventory_item_name,
    COALESCE(SUM(oiu.quantity_used), 0) AS total_used
FROM inventory_items i
LEFT JOIN orderinventoryusage oiu ON i.id = oiu.inventory_item_id
LEFT JOIN orders o ON oiu.order_id = o.id
GROUP BY DATE_TRUNC('month', o.order_date), i.id, i.name
ORDER BY month DESC, total_used DESC;

-- Initialize balance records for different payment types
INSERT INTO balance (payment_type, amount, acquiring_fee_percent) VALUES
    ('Cash', 0, 0),
    ('Card', 0, 2.5),
    ('Transfer', 0, 0)
ON CONFLICT (payment_type) DO NOTHING;

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Database schema initialized successfully!';
    RAISE NOTICE 'All tables, indexes, and views have been created.';
    RAISE NOTICE 'Next step: Run the application to create the owner user.';
END $$;
