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
                
                // Проверяем активацию перед созданием таблиц
                _activationService.EnsureActivated();
                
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
                    
                    // Инициализируем начальные данные
                    await InitializeDefaultDataAsync();
                    
                    // Создаем пользователя owner
                    await CreateOwnerUserAsync();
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
                
                // Проверяем, есть ли пользователь owner
                await CreateOwnerUserAsync();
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
            // Инициализируем записи баланса для разных типов оплаты
            var balanceRecords = await _context.Balances.CountAsync();
            
            if (balanceRecords == 0)
            {
                _logger.LogInformation("Создание начальных записей баланса...");
                
                var balances = new[]
                {
                    new Balance
                    {
                        PaymentType = PaymentType.Cash.ToString(),
                        Amount = 0,
                        AcquiringFeePercent = 0,
                        UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
                    },
                    new Balance
                    {
                        PaymentType = PaymentType.Card.ToString(),
                        Amount = 0,
                        AcquiringFeePercent = 2.5m,
                        UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
                    },
                    new Balance
                    {
                        PaymentType = PaymentType.BankTerminal.ToString(),
                        Amount = 0,
                        AcquiringFeePercent = 0,
                        UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
                    }
                };

                _context.Balances.AddRange(balances);
                await _context.SaveChangesAsync();
                
                _logger.LogInformation("✓ Начальные записи баланса созданы (Cash, Card, BankTerminal)");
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
            var workerFixedAmountExists = await CheckColumnExistsAsync("orderworkers", "fixed_amount");
            if (!workerFixedAmountExists)
            {
                _logger.LogInformation("Добавление колонки fixed_amount в таблицу orderworkers...");
                await _context.Database.ExecuteSqlRawAsync(
                    "ALTER TABLE orderworkers ADD COLUMN fixed_amount NUMERIC(10,2)");
                _logger.LogInformation("✓ Колонка fixed_amount добавлена в orderworkers");
            }
            
            _logger.LogInformation("✓ Все миграции применены успешно");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Ошибка при применении миграций (не критично)");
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
