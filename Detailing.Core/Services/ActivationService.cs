using Microsoft.Extensions.Logging;

namespace Detailing.Core.Services;

public class ActivationService
{
    private const string DEFAULT_ACTIVATION_KEY = "3C90L5H6MSC969NO72HRCR5T2DDMOI";
    private const string ACTIVATION_FILE = ".activation";
    private const string ENV_ACTIVATION_KEY = "ACTIVATION_KEY";
    private readonly ILogger<ActivationService> _logger;

    public ActivationService(ILogger<ActivationService> logger)
    {
        _logger = logger;
    }

    private string GetExpectedActivationKey()
    {
        // Приоритет: переменная окружения -> дефолтный ключ
        var envKey = Environment.GetEnvironmentVariable(ENV_ACTIVATION_KEY);
        return !string.IsNullOrWhiteSpace(envKey) ? envKey.Trim() : DEFAULT_ACTIVATION_KEY;
    }

    public bool IsActivated()
    {
        try
        {
            var expectedKey = GetExpectedActivationKey();

            // Проверяем файл активации
            if (File.Exists(ACTIVATION_FILE))
            {
                var storedKey = File.ReadAllText(ACTIVATION_FILE).Trim();
                if (storedKey == expectedKey)
                {
                    return true;
                }
            }

            // Если переменная окружения установлена, автоматически активируем
            var envKey = Environment.GetEnvironmentVariable(ENV_ACTIVATION_KEY);
            if (!string.IsNullOrWhiteSpace(envKey))
            {
                _logger.LogInformation("Обнаружен ключ активации в переменных окружения");
                try
                {
                    File.WriteAllText(ACTIVATION_FILE, expectedKey);
                    _logger.LogInformation("Программа автоматически активирована через переменную окружения");
                    return true;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Не удалось сохранить файл активации, но ключ валиден");
                    return true; // Ключ валиден, даже если не удалось сохранить файл
                }
            }

            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при проверке активации");
            return false;
        }
    }

    public bool RequestActivation()
    {
        try
        {
            var expectedKey = GetExpectedActivationKey();

            // Проверяем, запущены ли мы в интерактивном режиме
            bool isInteractive = Environment.UserInteractive && !Console.IsInputRedirected;

            if (!isInteractive)
            {
                _logger.LogError("Программа не активирована. Установите переменную окружения ACTIVATION_KEY или создайте файл .activation");
                return false;
            }

            Console.WriteLine();
            Console.WriteLine("╔════════════════════════════════════════════════════════╗");
            Console.WriteLine("║  ТРЕБУЕТСЯ АКТИВАЦИЯ ПРОГРАММЫ                         ║");
            Console.WriteLine("╠════════════════════════════════════════════════════════╣");
            Console.WriteLine("║  Для продолжения работы введите ключ активации         ║");
            Console.WriteLine("╚════════════════════════════════════════════════════════╝");
            Console.WriteLine();
            Console.Write("Введите ключ активации: ");
            
            var inputKey = Console.ReadLine()?.Trim();

            if (string.IsNullOrEmpty(inputKey))
            {
                _logger.LogError("Ключ активации не был введен");
                Console.WriteLine();
                Console.WriteLine("╔════════════════════════════════════════════════════════╗");
                Console.WriteLine("║  ОШИБКА: Ключ активации не был введен                 ║");
                Console.WriteLine("╚════════════════════════════════════════════════════════╝");
                Console.WriteLine();
                return false;
            }

            if (inputKey != expectedKey)
            {
                _logger.LogError("Неверный ключ активации");
                Console.WriteLine();
                Console.WriteLine("╔════════════════════════════════════════════════════════╗");
                Console.WriteLine("║  ОШИБКА: Неверный ключ активации                      ║");
                Console.WriteLine("╠════════════════════════════════════════════════════════╣");
                Console.WriteLine("║  Программа будет остановлена                           ║");
                Console.WriteLine("╚════════════════════════════════════════════════════════╝");
                Console.WriteLine();
                return false;
            }

            // Сохраняем ключ активации
            File.WriteAllText(ACTIVATION_FILE, expectedKey);
            
            _logger.LogInformation("Программа успешно активирована");
            Console.WriteLine();
            Console.WriteLine("╔════════════════════════════════════════════════════════╗");
            Console.WriteLine("║  УСПЕХ: Программа успешно активирована!               ║");
            Console.WriteLine("╚════════════════════════════════════════════════════════╝");
            Console.WriteLine();

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при активации программы");
            Console.WriteLine();
            Console.WriteLine("╔════════════════════════════════════════════════════════╗");
            Console.WriteLine("║  ОШИБКА: Не удалось активировать программу            ║");
            Console.WriteLine("╚════════════════════════════════════════════════════════╝");
            Console.WriteLine();
            return false;
        }
    }

    public void EnsureActivated()
    {
        if (!IsActivated())
        {
            if (!RequestActivation())
            {
                _logger.LogCritical("Программа не активирована. Завершение работы.");
                Environment.Exit(1);
            }
        }
        else
        {
            _logger.LogInformation("Программа активирована");
        }
    }
}
