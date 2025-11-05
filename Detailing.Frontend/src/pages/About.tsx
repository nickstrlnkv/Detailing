import { useState } from 'react';
import { MessageCircle, Code, Database, Palette, X } from 'lucide-react';

console.log("Каждая деталь в этом приложении — как мысль о тебе.");
export default function About() {
  const [clickCount, setClickCount] = useState(0);
  const [showSecret, setShowSecret] = useState(false);
  const [clickTimeout, setClickTimeout] = useState<number | null>(null);

  const handleVersionClick = () => {
    if (clickTimeout) {
      clearTimeout(clickTimeout);
    }

    const newCount = clickCount + 1;
    setClickCount(newCount);

    if (false) {
      setShowSecret(true);
      setClickCount(0);
    } else {
      const timeout = window.setTimeout(() => {
        setClickCount(0);
      }, 1000);
      setClickTimeout(timeout);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">О приложении</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Информация о системе управления детейлинг-центром</p>
      </div>

      {/* App Description */}
      <div className="card">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 bg-primary-100 dark:bg-primary-900 rounded-lg">
            <Code className="h-6 w-6 text-primary-600 dark:text-primary-400" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">13 Детейлинг - Система управления</h2>
        </div>
        
        <div className="space-y-4 text-gray-700 dark:text-gray-300">
          <p>
            <strong>13 Детейлинг</strong> - это современная система управления для детейлинг-центров, 
            разработанная для автоматизации всех бизнес-процессов и повышения эффективности работы.
          </p>
          
          <p>
            Приложение предоставляет полный набор инструментов для управления заказами, клиентами, 
            услугами, инвентарем, работниками и финансовой отчетностью.
          </p>
        </div>
      </div>

      {/* Features */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Основные возможности</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="p-2 bg-blue-100 rounded">
              <span className="text-2xl">📋</span>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 dark:text-gray-100">Управление заказами</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Создание, отслеживание и управление заказами с различными статусами
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="p-2 bg-green-100 rounded">
              <span className="text-2xl">👥</span>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 dark:text-gray-100">База клиентов</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Хранение информации о клиентах и их автомобилях
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="p-2 bg-purple-100 rounded">
              <span className="text-2xl">🔧</span>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 dark:text-gray-100">Услуги</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Управление каталогом услуг и ценообразованием
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="p-2 bg-yellow-100 rounded">
              <span className="text-2xl">📦</span>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 dark:text-gray-100">Инвентарь</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Учет расходных материалов и контроль остатков
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="p-2 bg-orange-100 rounded">
              <span className="text-2xl">👨‍💼</span>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 dark:text-gray-100">Работники</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Управление персоналом и расчет комиссий
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="p-2 bg-red-100 rounded">
              <span className="text-2xl">📊</span>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 dark:text-gray-100">Отчеты и аналитика</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Детальная статистика по выручке, прибыли и работникам
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Stack */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Технологический стек</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Palette className="h-5 w-5 text-blue-600" />
              <h4 className="font-medium text-gray-900 dark:text-gray-100">Frontend</h4>
            </div>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li>• React 18</li>
              <li>• TypeScript</li>
              <li>• TailwindCSS</li>
              <li>• Recharts</li>
              <li>• React Query</li>
              <li>• Vite</li>
            </ul>
          </div>

          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Database className="h-5 w-5 text-green-600" />
              <h4 className="font-medium text-gray-900 dark:text-gray-100">Backend</h4>
            </div>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li>• ASP.NET Core 8</li>
              <li>• C# 12</li>
              <li>• Entity Framework Core</li>
              <li>• PostgreSQL</li>
              <li>• JWT Authentication</li>
            </ul>
          </div>

          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Code className="h-5 w-5 text-purple-600" />
              <h4 className="font-medium text-gray-900 dark:text-gray-100">Архитектура</h4>
            </div>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li>• Clean Architecture</li>
              <li>• Repository Pattern</li>
              <li>• RESTful API</li>
              <li>• SPA (Single Page App)</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Contact Information */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Контакты автора</h3>
        <div className="space-y-4">
          <div className="flex items-center space-x-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
              <MessageCircle className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Телеграм</p>
              <a 
                href="https://t.me/weshallsee" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                @weshallsee
              </a>
            </div>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              По вопросам сотрудничества, технической поддержки или предложений по улучшению 
              системы - свяжитесь со мной в Telegram.
            </p>
          </div>
        </div>
      </div>

      {/* Changelog */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">История изменений</h3>
        <div className="space-y-6">
          {/* Version 1.1.0 */}
          <div className="border-l-4 border-blue-500 pl-4">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-lg font-bold text-blue-600 dark:text-blue-400">v1.1.0</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">• Ноябрь 2025</span>
            </div>
            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              <div>
                <p className="font-medium text-green-600 dark:text-green-400 mb-1">✨ Добавлено:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Возможность ручной корректировки стоимости расходников в заказе</li>
                  <li>Система уведомлений для работников о новых заказах</li>
                </ul>
              </div>
              <div className="mt-3">
                <p className="font-medium text-blue-600 dark:text-blue-400 mb-1">🔧 Исправлено:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Дублирование зарплаты работников при изменении расходников</li>
                  <li>Ошибка при отправке уведомлений</li>
                </ul>
              </div>
              <div className="mt-3">
                <p className="font-medium text-purple-600 dark:text-purple-400 mb-1">⚡ Улучшено:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Оптимизирован процесс инициализации базы данных</li>
                  <li>Проверка базы данных на соответствие</li>
                  <li>Добавлено отображение ручной корректировки в информации о заказе</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Version 1.0.0 */}
          <div className="border-l-4 border-primary-500 pl-4">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-lg font-bold text-primary-600 dark:text-primary-400">v1.0.0</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">• Октябрь 2025</span>
            </div>
            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              <div>
                <p className="font-medium text-green-600 dark:text-green-400 mb-1">✨ Добавлено:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Система управления заказами</li>
                  <li>База клиентов и автомобилей</li>
                  <li>Управление услугами и ценообразованием</li>
                  <li>Учет инвентаря и расходных материалов</li>
                  <li>Управление работниками и расчет комиссий</li>
                  <li>Отчеты и аналитика по выручке и прибыли</li>
                  <li>Темная тема интерфейса</li>
                  <li>JWT авторизация и система ролей</li>
                  <li>Система активации приложения</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Placeholder for future updates */}
          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
              Здесь будут отображаться будущие обновления приложения
            </p>
          </div>
        </div>
      </div>

      {/* Version Info */}
      <div 
        className="card bg-gray-50 dark:bg-gray-700 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
        onClick={handleVersionClick}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Версия приложения</p>
            <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">1.1.0</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600 dark:text-gray-400">Дата релиза</p>
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Ноябрь 2025</p>
          </div>
        </div>
      </div>

      {/* Secret Message Alert */}
      {showSecret && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6 relative animate-fade-in">
            <button
              onClick={() => setShowSecret(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="text-center">
              <div className="mb-4">
                <span className="text-4xl">💝</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                Heart.log
              </h3>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Код писал, кофе пил, каждую деталь делал с мыслью о тебе, З. 
                Создавал порядок для бизнеса, а в сердце всё равно хаос.
              </p>
              <button
                onClick={() => setShowSecret(false)}
                className="mt-6 btn btn-primary w-full"
              >
                ❤️ Забыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
