using Detailing.Core.Data;
using Detailing.Core.Entities;
using Detailing.Core.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Detailing.Core.Services;

public class DatabaseInitializationService
{
    private readonly DetailingDatabaseContext _context;
    private readonly ILogger<DatabaseInitializationService> _logger;
    private readonly ActivationService _activationService;

    public DatabaseInitializationService(
        DetailingDatabaseContext context,
        ILogger<DatabaseInitializationService> logger,
        ActivationService activationService)
    {
        _context = context;
        _logger = logger;
        _activationService = activationService;
    }

    public async Task InitializeAsync()
    {
        try
        {
            // Ждем готовности базы данных с повторными попытками
            var canConnect = await WaitForDatabaseAsync();
            
            if (!canConnect)
            {
                _logger.LogError("Не удалось подключиться к базе данных после нескольких попыток");
                _logger.LogWarning("Приложение запустится, но база данных недоступна");
                return;
            }

            _logger.LogInformation("Подключение к базе данных установлено");

            // Проверяем, существуют ли таблицы
            var tablesExist = await CheckIfTablesExistAsync();

            if (!tablesExist)
            {
                _logger.LogInformation("Таблицы не найдены. Создание базы данных на основе Entity Framework моделей...");
                
                // Создаем таблицы на основе моделей Entity Framework
                // EnsureCreatedAsync создает все таблицы, определенные в DbContext
                var created = await _context.Database.EnsureCreatedAsync();
                
                if (created)
                {
                    _logger.LogInformation("✓ Все таблицы успешно созданы на основе Entity Framework моделей:");
                    _logger.LogInformation("  - users (пользователи)");
                    _logger.LogInformation("  - clients (клиенты)");
                    _logger.LogInformation("  - client_vehicles (автомобили клиентов)");
                    _logger.LogInformation("  - services (услуги)");
                    _logger.LogInformation("  - inventory_items (расходные материалы)");
                    _logger.LogInformation("  - orders (заказы)");
                    _logger.LogInformation("  - orderservices (услуги в заказе)");
                    _logger.LogInformation("  - orderworkers (работники в заказе)");
                    _logger.LogInformation("  - orderinventoryusage (использование материалов)");
                    _logger.LogInformation("  - balance (баланс)");
                    _logger.LogInformation("  - balance_transaction (транзакции)");
                    _logger.LogInformation("  - worker_ratings (оценки работников)");
                    _logger.LogInformation("  - notifications (уведомления)");
                    _logger.LogInformation("  - system_settings (настройки системы)");
                    _logger.LogInformation("  - partners (партнеры)");
                    _logger.LogInformation("  - partner_transactions (транзакции партнеров)");
                    _logger.LogInformation("  - fund_accounts (фонды)");
                    _logger.LogInformation("  - fund_transactions (операции по фондам)");
                    _logger.LogInformation("  - training_incomes (поступления за обучение)");
                    _logger.LogInformation("  - partner_personal_expenses (личные траты партнеров)");
                    
                    // Инициализируем начальные данные (счета, фонды, настройки, заготовки партнёров)
                    await InitializeDefaultDataAsync();
                    _logger.LogInformation("Система ожидает первоначальной настройки через веб-интерфейс (активация + 3 партнёра)");
                }
                else
                {
                    _logger.LogWarning("База данных уже существует");
                }
            }
            else
            {
                _logger.LogInformation("База данных уже инициализирована");
                
                // Применяем миграции для существующих баз данных
                await ApplyMigrationsAsync();
                
                // Проверяем и создаем начальные данные если их нет
                await InitializeDefaultDataAsync();
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при инициализации базы данных");
            throw;
        }
    }

    private async Task<bool> WaitForDatabaseAsync()
    {
        const int maxRetries = 30;
        const int delayMilliseconds = 2000; // 2 секунды между попытками

        for (int i = 1; i <= maxRetries; i++)
        {
            try
            {
                _logger.LogInformation($"Попытка подключения к базе данных ({i}/{maxRetries})...");
                
                // Пробуем выполнить простой запрос для проверки готовности БД
                await _context.Database.ExecuteSqlRawAsync("SELECT 1");
                
                _logger.LogInformation("✓ Успешное подключение к базе данных");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogWarning($"Попытка {i}/{maxRetries} не удалась: {ex.GetType().Name} - {ex.Message}");
                
                // Показываем более детальную информацию для первых нескольких попыток
                if (i <= 3)
                {
                    _logger.LogDebug($"Детали ошибки: {ex}");
                }
            }

            if (i < maxRetries)
            {
                await Task.Delay(delayMilliseconds);
            }
        }

        return false;
    }

    private async Task<bool> CheckIfTablesExistAsync()
    {
        try
        {
            // Проверяем существование таблицы users
            var usersTableExists = await _context.Users.AnyAsync();
            return true;
        }
        catch
        {
            return false;
        }
    }

    private async Task InitializeDefaultDataAsync()
    {
        try
        {
            var now = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

            // Инициализируем недостающие записи баланса для всех типов оплаты (включая Расчётный счёт)
            var defaultBalances = new[]
            {
                (Type: PaymentType.Cash.ToString(), Fee: 0m),
                (Type: PaymentType.Card.ToString(), Fee: 2.5m),
                (Type: PaymentType.BankTerminal.ToString(), Fee: 0m),
                (Type: PaymentType.SettlementAccount.ToString(), Fee: 0m)
            };

            var existingTypes = await _context.Balances.Select(b => b.PaymentType).ToListAsync();
            var missingBalances = defaultBalances
                .Where(b => !existingTypes.Contains(b.Type))
                .Select(b => new Balance
                {
                    PaymentType = b.Type,
                    Amount = 0,
                    AcquiringFeePercent = b.Fee,
                    UpdatedAt = now
                })
                .ToList();

            if (missingBalances.Count > 0)
            {
                _context.Balances.AddRange(missingBalances);
                await _context.SaveChangesAsync();
                _logger.LogInformation("✓ Добавлены счета баланса: {Types}", string.Join(", ", missingBalances.Select(b => b.PaymentType)));
            }

            // Инициализируем системные настройки по умолчанию
            if (!await _context.SystemSettings.AnyAsync())
            {
                var hasExistingOwner = await _context.Users.AnyAsync(u => u.Role == UserRole.Owner);
                _context.SystemSettings.Add(new SystemSettings
                {
                    DefaultConsumablesPercent = 20m,
                    DefaultWorkerPercent = 35m,
                    DefaultReservePercent = 10m,
                    IsActivated = _activationService.IsActivated() || hasExistingOwner,
                    IsPartnersConfigured = false,
                    UpdatedAt = now
                });
                await _context.SaveChangesAsync();
                _logger.LogInformation("✓ Созданы настройки системы по умолчанию (20% / 35% / 10%)");
            }

            // Инициализируем целевые фонды
            var existingFundCodes = await _context.FundAccounts.Select(f => f.Code).ToListAsync();
            var defaultFunds = new[]
            {
                (Code: "Reserve", Name: "Кубышка (непредвиденные расходы)"),
                (Code: "ConsumablesAndRent", Name: "Фонд расходников, аренды и коммуналки")
            };

            var missingFunds = defaultFunds
                .Where(f => !existingFundCodes.Contains(f.Code))
                .Select(f => new FundAccount
                {
                    Code = f.Code,
                    Name = f.Name,
                    Balance = 0m,
                    UpdatedAt = now
                })
                .ToList();

            if (missingFunds.Count > 0)
            {
                _context.FundAccounts.AddRange(missingFunds);
                await _context.SaveChangesAsync();
                _logger.LogInformation("✓ Созданы фонды: {Codes}", string.Join(", ", missingFunds.Select(f => f.Code)));
            }

            // Инициализируем 3 профилей партнёров (до первичной настройки)
            if (!await _context.Partners.AnyAsync())
            {
                _context.Partners.AddRange(
                    new Partner { DisplayName = "Партнёр 1", DefaultSharePercent = 30m, SortOrder = 1, IsActive = true, CreatedAt = now },
                    new Partner { DisplayName = "Партнёр 2", DefaultSharePercent = 30m, SortOrder = 2, IsActive = true, CreatedAt = now },
                    new Partner { DisplayName = "Партнёр 3", DefaultSharePercent = 30m, SortOrder = 3, IsActive = true, CreatedAt = now }
                );
                await _context.SaveChangesAsync();
                _logger.LogInformation("✓ Созданы 3 стартовых профиля партнёров (30% / 30% / 30%)");
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Ошибка при создании начальных данных (не критично)");
        }
    }

    private async Task CreateOwnerUserAsync()
    {
        try
        {
            // Проверяем, есть ли уже пользователь с ролью Owner
            var ownerExists = await _context.Users
                .AnyAsync(u => u.Role == UserRole.Owner);

            if (ownerExists)
            {
                _logger.LogInformation("Пользователь Owner уже существует");
                return;
            }

            // Генерируем случайный пароль
            var password = GeneratePassword();

            var owner = new User
            {
                Username = "owner",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
                Role = UserRole.Owner,
                CommissionPercent = 0,
                CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
            };

            _context.Users.Add(owner);
            await _context.SaveChangesAsync();

            // Выводим пароль в консоль
            _logger.LogWarning("╔════════════════════════════════════════════════════════╗");
            _logger.LogWarning("║  СОЗДАН ПОЛЬЗОВАТЕЛЬ OWNER                             ║");
            _logger.LogWarning("╠════════════════════════════════════════════════════════╣");
            _logger.LogWarning($"║  Имя пользователя: owner                               ║");
            _logger.LogWarning($"║  Пароль: {password,-45} ║");
            _logger.LogWarning("╠════════════════════════════════════════════════════════╣");
            _logger.LogWarning("║  СОХРАНИТЕ ЭТОТ ПАРОЛЬ! ОН БОЛЬШЕ НЕ БУДЕТ ПОКАЗАН!   ║");
            _logger.LogWarning("╚════════════════════════════════════════════════════════╝");

            Console.WriteLine();
            Console.WriteLine("╔════════════════════════════════════════════════════════╗");
            Console.WriteLine("║  СОЗДАН ПОЛЬЗОВАТЕЛЬ OWNER                             ║");
            Console.WriteLine("╠════════════════════════════════════════════════════════╣");
            Console.WriteLine($"║  Имя пользователя: owner                               ║");
            Console.WriteLine($"║  Пароль: {password,-45} ║");
            Console.WriteLine("╠════════════════════════════════════════════════════════╣");
            Console.WriteLine("║  СОХРАНИТЕ ЭТОТ ПАРОЛЬ! ОН БОЛЬШЕ НЕ БУДЕТ ПОКАЗАН!   ║");
            Console.WriteLine("╚════════════════════════════════════════════════════════╝");
            Console.WriteLine();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при создании пользователя Owner");
            throw;
        }
    }

    private async Task ApplyMigrationsAsync()
    {
        try
        {
            _logger.LogInformation("Проверка и применение миграций...");
            
            // Проверяем и добавляем колонку completed_at в таблицу orders
            var completedAtExists = await CheckColumnExistsAsync("orders", "completed_at");
            if (!completedAtExists)
            {
                _logger.LogInformation("Добавление колонки completed_at в таблицу orders...");
                await _context.Database.ExecuteSqlRawAsync(
                    "ALTER TABLE orders ADD COLUMN completed_at TIMESTAMP WITHOUT TIME ZONE");
                _logger.LogInformation("✓ Колонка completed_at добавлена");
            }
            
            // Проверяем и добавляем колонку payment_type в таблицу orders
            var paymentTypeExists = await CheckColumnExistsAsync("orders", "payment_type");
            if (!paymentTypeExists)
            {
                _logger.LogInformation("Добавление колонки payment_type в таблицу orders...");
                await _context.Database.ExecuteSqlRawAsync(
                    "ALTER TABLE orders ADD COLUMN payment_type VARCHAR(50)");
                _logger.LogInformation("✓ Колонка payment_type добавлена");
            }
            
            // Проверяем и добавляем колонку acquiring_fee в таблицу orders
            var acquiringFeeExists = await CheckColumnExistsAsync("orders", "acquiring_fee");
            if (!acquiringFeeExists)
            {
                _logger.LogInformation("Добавление колонки acquiring_fee в таблицу orders...");
                await _context.Database.ExecuteSqlRawAsync(
                    "ALTER TABLE orders ADD COLUMN acquiring_fee NUMERIC(10,2)");
                _logger.LogInformation("✓ Колонка acquiring_fee добавлена");
            }
            
            // Проверяем и добавляем колонку overhead_amount в таблицу orders
            var overheadAmountExists = await CheckColumnExistsAsync("orders", "overhead_amount");
            if (!overheadAmountExists)
            {
                _logger.LogInformation("Добавление колонки overhead_amount в таблицу orders...");
                await _context.Database.ExecuteSqlRawAsync(
                    "ALTER TABLE orders ADD COLUMN overhead_amount NUMERIC(10,2)");
                _logger.LogInformation("✓ Колонка overhead_amount добавлена");
            }
            
            // Проверяем и добавляем колонку acquiring_fee_percent в таблицу balance
            var acquiringFeePercentExists = await CheckColumnExistsAsync("balance", "acquiring_fee_percent");
            if (!acquiringFeePercentExists)
            {
                _logger.LogInformation("Добавление колонки acquiring_fee_percent в таблицу balance...");
                await _context.Database.ExecuteSqlRawAsync(
                    "ALTER TABLE balance ADD COLUMN acquiring_fee_percent NUMERIC(5,2) DEFAULT 0");
                _logger.LogInformation("✓ Колонка acquiring_fee_percent добавлена");
            }
            
            // Проверяем и добавляем колонку manual_consumables_cost в таблицу orders
            var manualConsumablesCostExists = await CheckColumnExistsAsync("orders", "manual_consumables_cost");
            if (!manualConsumablesCostExists)
            {
                _logger.LogInformation("Добавление колонки manual_consumables_cost в таблицу orders...");
                await _context.Database.ExecuteSqlRawAsync(
                    "ALTER TABLE orders ADD COLUMN manual_consumables_cost NUMERIC(10,2) DEFAULT 0");
                _logger.LogInformation("✓ Колонка manual_consumables_cost добавлена");
            }
            
            // Проверяем и создаем таблицу notifications
            var notificationsTableExists = await CheckTableExistsAsync("notifications");
            if (!notificationsTableExists)
            {
                _logger.LogInformation("Создание таблицы notifications...");
                await _context.Database.ExecuteSqlRawAsync(@"
                    CREATE TABLE notifications (
                        id SERIAL PRIMARY KEY,
                        user_id INTEGER NOT NULL,
                        order_id INTEGER,
                        title VARCHAR(255) NOT NULL,
                        message TEXT NOT NULL,
                        is_read BOOLEAN NOT NULL DEFAULT FALSE,
                        created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
                        CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                        CONSTRAINT fk_notifications_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
                    )");
                _logger.LogInformation("✓ Таблица notifications создана");
            }
            
            // Проверяем и добавляем колонку payment_type в таблицу orderworkers
            var workerPaymentTypeExists = await CheckColumnExistsAsync("orderworkers", "payment_type");
            if (!workerPaymentTypeExists)
            {
                _logger.LogInformation("Добавление колонки payment_type в таблицу orderworkers...");
                await _context.Database.ExecuteSqlRawAsync(
                    "ALTER TABLE orderworkers ADD COLUMN payment_type VARCHAR(20) DEFAULT 'Percent'");
                _logger.LogInformation("✓ Колонка payment_type добавлена в orderworkers");
            }
            
            // Проверяем и добавляем колонку fixed_amount в таблицу orderworkers
            await EnsureColumnAsync("orderworkers", "fixed_amount", "NUMERIC(10,2)");
            await EnsureColumnAsync("orderworkers", "order_service_id", "INTEGER REFERENCES orderservices(id) ON DELETE CASCADE");

            // Новые колонки в таблице services
            await EnsureColumnAsync("services", "default_worker_percent", "NUMERIC(5,2)");
            await EnsureColumnAsync("services", "default_consumables_percent", "NUMERIC(5,2)");
            await EnsureColumnAsync("services", "partner_split_mode", "VARCHAR(20) NOT NULL DEFAULT 'Equal30'");
            await EnsureColumnAsync("services", "p1_percent", "NUMERIC(5,2)");
            await EnsureColumnAsync("services", "p2_percent", "NUMERIC(5,2)");
            await EnsureColumnAsync("services", "p3_percent", "NUMERIC(5,2)");
            await EnsureColumnAsync("services", "reserve_percent", "NUMERIC(5,2)");

            // Новые колонки в таблице orderservices
            await EnsureColumnAsync("orderservices", "consumables_percent", "NUMERIC(5,2) NOT NULL DEFAULT 20");
            await EnsureColumnAsync("orderservices", "consumables_cost", "NUMERIC(12,2) NOT NULL DEFAULT 0");
            await EnsureColumnAsync("orderservices", "is_manual_consumables", "BOOLEAN NOT NULL DEFAULT FALSE");
            await EnsureColumnAsync("orderservices", "acquiring_fee_amount", "NUMERIC(12,2) NOT NULL DEFAULT 0");
            await EnsureColumnAsync("orderservices", "total_worker_percent", "NUMERIC(5,2) NOT NULL DEFAULT 35");
            await EnsureColumnAsync("orderservices", "worker_split_mode", "VARCHAR(20) NOT NULL DEFAULT 'Equal'");
            await EnsureColumnAsync("orderservices", "p1_percent", "NUMERIC(5,2) NOT NULL DEFAULT 30");
            await EnsureColumnAsync("orderservices", "p2_percent", "NUMERIC(5,2) NOT NULL DEFAULT 30");
            await EnsureColumnAsync("orderservices", "p3_percent", "NUMERIC(5,2) NOT NULL DEFAULT 30");
            await EnsureColumnAsync("orderservices", "reserve_percent", "NUMERIC(5,2) NOT NULL DEFAULT 10");
            await EnsureColumnAsync("orderservices", "p1_amount", "NUMERIC(12,2) NOT NULL DEFAULT 0");
            await EnsureColumnAsync("orderservices", "p2_amount", "NUMERIC(12,2) NOT NULL DEFAULT 0");
            await EnsureColumnAsync("orderservices", "p3_amount", "NUMERIC(12,2) NOT NULL DEFAULT 0");
            await EnsureColumnAsync("orderservices", "reserve_amount", "NUMERIC(12,2) NOT NULL DEFAULT 0");

            // Новые таблицы v2
            await EnsureTableAsync("system_settings", @"
                CREATE TABLE system_settings (
                    id SERIAL PRIMARY KEY,
                    default_consumables_percent NUMERIC(5,2) NOT NULL DEFAULT 20,
                    default_worker_percent NUMERIC(5,2) NOT NULL DEFAULT 35,
                    default_reserve_percent NUMERIC(5,2) NOT NULL DEFAULT 10,
                    is_activated BOOLEAN NOT NULL DEFAULT FALSE,
                    is_partners_configured BOOLEAN NOT NULL DEFAULT FALSE,
                    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
                )");
            await EnsureColumnAsync("system_settings", "is_activated", "BOOLEAN NOT NULL DEFAULT FALSE");

            await EnsureTableAsync("partners", @"
                CREATE TABLE partners (
                    id SERIAL PRIMARY KEY,
                    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                    display_name VARCHAR(100) NOT NULL,
                    default_share_percent NUMERIC(5,2) NOT NULL DEFAULT 30,
                    balance NUMERIC(12,2) NOT NULL DEFAULT 0,
                    personal_debt_balance NUMERIC(12,2) NOT NULL DEFAULT 0,
                    sort_order INTEGER NOT NULL DEFAULT 1,
                    is_active BOOLEAN NOT NULL DEFAULT TRUE,
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
                )");

            await EnsureTableAsync("partner_transactions", @"
                CREATE TABLE partner_transactions (
                    id SERIAL PRIMARY KEY,
                    partner_id INTEGER NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
                    order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
                    order_service_id INTEGER REFERENCES orderservices(id) ON DELETE SET NULL,
                    amount NUMERIC(12,2) NOT NULL,
                    transaction_type VARCHAR(50) NOT NULL,
                    payment_type VARCHAR(50),
                    description TEXT,
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
                )");

            await EnsureTableAsync("fund_accounts", @"
                CREATE TABLE fund_accounts (
                    id SERIAL PRIMARY KEY,
                    code VARCHAR(50) NOT NULL UNIQUE,
                    name VARCHAR(150) NOT NULL,
                    balance NUMERIC(12,2) NOT NULL DEFAULT 0,
                    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
                )");

            await EnsureTableAsync("fund_transactions", @"
                CREATE TABLE fund_transactions (
                    id SERIAL PRIMARY KEY,
                    fund_id INTEGER NOT NULL REFERENCES fund_accounts(id) ON DELETE CASCADE,
                    amount NUMERIC(12,2) NOT NULL,
                    transaction_type VARCHAR(50) NOT NULL,
                    category VARCHAR(50) NOT NULL,
                    payment_type VARCHAR(50),
                    order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
                    description TEXT,
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
                )");

            await EnsureTableAsync("training_incomes", @"
                CREATE TABLE training_incomes (
                    id SERIAL PRIMARY KEY,
                    amount NUMERIC(12,2) NOT NULL,
                    payment_type VARCHAR(50) NOT NULL DEFAULT 'SettlementAccount',
                    target_category VARCHAR(50) NOT NULL,
                    description TEXT,
                    training_date TIMESTAMP WITHOUT TIME ZONE NOT NULL,
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
                )");

            await EnsureTableAsync("partner_personal_expenses", @"
                CREATE TABLE partner_personal_expenses (
                    id SERIAL PRIMARY KEY,
                    partner_id INTEGER NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
                    amount NUMERIC(12,2) NOT NULL,
                    description TEXT,
                    expense_date TIMESTAMP WITHOUT TIME ZONE NOT NULL,
                    is_reimbursed BOOLEAN NOT NULL DEFAULT FALSE,
                    reimbursed_at TIMESTAMP WITHOUT TIME ZONE,
                    reimbursed_payment_type VARCHAR(50),
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
                )");
            
            _logger.LogInformation("✓ Все миграции применены успешно");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Ошибка при применении миграций (не критично)");
        }
    }

    private async Task EnsureTableAsync(string tableName, string createSql)
    {
        if (!await CheckTableExistsAsync(tableName))
        {
            _logger.LogInformation("Создание таблицы {TableName}...", tableName);
            await _context.Database.ExecuteSqlRawAsync(createSql);
            _logger.LogInformation("✓ Таблица {TableName} создана", tableName);
        }
    }

    private async Task EnsureColumnAsync(string tableName, string columnName, string columnDefinition)
    {
        if (!await CheckColumnExistsAsync(tableName, columnName))
        {
            _logger.LogInformation("Добавление колонки {ColumnName} в таблицу {TableName}...", columnName, tableName);
            var sql = string.Concat("ALTER TABLE ", tableName, " ADD COLUMN ", columnName, " ", columnDefinition);
            await _context.Database.ExecuteSqlRawAsync(sql);
            _logger.LogInformation("✓ Колонка {ColumnName} добавлена в {TableName}", columnName, tableName);
        }
    }
    
    private async Task<bool> CheckTableExistsAsync(string tableName)
    {
        try
        {
            var query = $@"
                SELECT EXISTS (
                    SELECT 1 FROM information_schema.tables 
                    WHERE table_name = '{tableName}'
                )";
            
            var connection = _context.Database.GetDbConnection();
            var wasOpen = connection.State == System.Data.ConnectionState.Open;
            
            if (!wasOpen)
            {
                await connection.OpenAsync();
            }
            
            try
            {
                using var command = connection.CreateCommand();
                command.CommandText = query;
                var result = await command.ExecuteScalarAsync();
                return result != null && (bool)result;
            }
            finally
            {
                if (!wasOpen)
                {
                    await connection.CloseAsync();
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, $"Ошибка при проверке существования таблицы {tableName}");
            return false;
        }
    }
    
    private async Task<bool> CheckColumnExistsAsync(string tableName, string columnName)
    {
        try
        {
            var query = $@"
                SELECT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = '{tableName}' AND column_name = '{columnName}'
                )";
            
            var connection = _context.Database.GetDbConnection();
            var wasOpen = connection.State == System.Data.ConnectionState.Open;
            
            if (!wasOpen)
            {
                await connection.OpenAsync();
            }
            
            try
            {
                using var command = connection.CreateCommand();
                command.CommandText = query;
                var result = await command.ExecuteScalarAsync();
                return result != null && (bool)result;
            }
            finally
            {
                if (!wasOpen)
                {
                    await connection.CloseAsync();
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, $"Ошибка при проверке существования колонки {columnName} в таблице {tableName}");
            return false;
        }
    }

    private string GeneratePassword()
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
        var random = new Random();
        var password = new char[12];
        
        for (int i = 0; i < password.Length; i++)
        {
            password[i] = chars[random.Next(chars.Length)];
        }
        
        return new string(password);
    }
}
