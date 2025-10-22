-- ========================================
-- Добавление системы оценок работников и имени пользователя
-- ========================================

-- 1. Добавляем столбец "name" в таблицу users
ALTER TABLE users 
ADD COLUMN name VARCHAR(100);

COMMENT ON COLUMN users.name IS 'Имя владельца аккаунта (например, Иван, Петр)';

-- 2. Создаем таблицу для оценок работников
CREATE TABLE IF NOT EXISTS worker_ratings (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL,
    worker_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_worker_ratings_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_worker_ratings_worker FOREIGN KEY (worker_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT unique_order_worker_rating UNIQUE (order_id, worker_id)
);

COMMENT ON TABLE worker_ratings IS 'Оценки работников за выполненные заказы';
COMMENT ON COLUMN worker_ratings.order_id IS 'ID заказа';
COMMENT ON COLUMN worker_ratings.worker_id IS 'ID работника';
COMMENT ON COLUMN worker_ratings.rating IS 'Оценка от 1 до 5 звезд';
COMMENT ON COLUMN worker_ratings.comment IS 'Комментарий к оценке (опционально)';
COMMENT ON COLUMN worker_ratings.created_at IS 'Дата и время создания оценки';

-- Создаем индексы для быстрого поиска
CREATE INDEX idx_worker_ratings_order_id ON worker_ratings(order_id);
CREATE INDEX idx_worker_ratings_worker_id ON worker_ratings(worker_id);
CREATE INDEX idx_worker_ratings_rating ON worker_ratings(rating);

-- Проверяем результат
SELECT 
    id,
    username,
    name,
    role
FROM users
LIMIT 5;

SELECT 
    id,
    order_id,
    worker_id,
    rating,
    comment,
    created_at
FROM worker_ratings
LIMIT 5;

-- Пример добавления имени существующему пользователю (опционально)
-- UPDATE users SET name = 'Иван' WHERE username = 'worker1';
-- UPDATE users SET name = 'Петр' WHERE username = 'worker2';
