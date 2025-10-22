-- ========================================
-- Добавление поля "name" в таблицу users
-- ========================================

-- Проверяем, существует ли уже столбец name
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'users' 
        AND column_name = 'name'
    ) THEN
        -- Добавляем столбец name
        ALTER TABLE users ADD COLUMN name VARCHAR(100);
        
        -- Добавляем комментарий
        COMMENT ON COLUMN users.name IS 'Настоящее имя пользователя (например, Иван, Петр)';
        
        RAISE NOTICE 'Столбец "name" успешно добавлен в таблицу users';
    ELSE
        RAISE NOTICE 'Столбец "name" уже существует в таблице users';
    END IF;
END $$;

-- Создаем индекс для быстрого поиска по имени (опционально)
CREATE INDEX IF NOT EXISTS idx_users_name ON users(name);

-- Примеры обновления существующих пользователей (раскомментируйте и измените по необходимости)
-- UPDATE users SET name = 'Иван' WHERE username = 'worker1';
-- UPDATE users SET name = 'Петр' WHERE username = 'worker2';
-- UPDATE users SET name = 'Алексей' WHERE username = 'admin1';

-- Проверка результата
SELECT id, username, name, role FROM users ORDER BY id;
