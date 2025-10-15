using Microsoft.Extensions.Logging;

namespace Detailing.Core.Services;

public class ActivationService
{
    private const string ACTIVATION_KEY = "3C90L5H6MSC969NO72HRCR5T2DDMOI";
    private const string ACTIVATION_FILE = ".activation";
    private readonly ILogger<ActivationService> _logger;

    public ActivationService(ILogger<ActivationService> logger)
    {
        _logger = logger;
    }

    public bool IsActivated()
    {
        try
        {
            if (!File.Exists(ACTIVATION_FILE))
            {
                return false;
            }

            var storedKey = File.ReadAllText(ACTIVATION_FILE).Trim();
            return storedKey == ACTIVATION_KEY;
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

            if (inputKey != ACTIVATION_KEY)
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
            File.WriteAllText(ACTIVATION_FILE, ACTIVATION_KEY);
            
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
