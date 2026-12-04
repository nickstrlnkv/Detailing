import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Home, 
  BarChart3, 
  Users, 
  Wrench, 
  ShoppingCart, 
  Package, 
  Settings,
  Bell,
  Info,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  User as UserIcon,
  Wallet,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { useState, useEffect } from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

const navigation = [
  { name: 'Главная', href: '/', icon: Home, roles: ['Owner', 'Admin', 'Accountant'] },
  { name: 'Отчеты', href: '/reports', icon: BarChart3, roles: ['Owner', 'Admin', 'Accountant'] },
  { name: 'Клиенты', href: '/clients', icon: Users, roles: ['Owner', 'Admin', 'Accountant'] },
  { name: 'Услуги', href: '/services', icon: Wrench, roles: ['Owner', 'Admin'] },
  { name: 'Заказы', href: '/orders', icon: ShoppingCart, roles: ['Owner', 'Admin', 'Accountant'] },
  { name: 'Инвентарь', href: '/inventory', icon: Package, roles: ['Owner', 'Admin', 'Accountant'] },
  { name: 'Расходы', href: '/expenses', icon: Wallet, roles: ['Owner', 'Admin', 'Accountant'] },
  { name: 'Мой профиль', href: '/my-profile', icon: UserIcon, roles: ['Owner', 'Admin', 'Accountant', 'Worker'] },
  { name: 'Уведомления', href: '/notifications', icon: Bell, roles: ['Owner', 'Admin', 'Accountant', 'Worker'] },
  { name: 'Настройки', href: '/settings', icon: Settings, roles: ['Owner', 'Admin', 'Accountant', 'Worker'] },
  { name: 'О приложении', href: '/about', icon: Info, roles: ['Owner', 'Admin', 'Accountant', 'Worker'] },
];

export default function Layout({ children }: LayoutProps) {
  const { isAuthenticated, username, role, logout } = useAuthStore();
  const { isDarkMode, toggleTheme, initializeTheme } = useThemeStore();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    initializeTheme();
  }, [initializeTheme]);

  // Фильтруем навигацию по роли пользователя
  const filteredNavigation = navigation.filter(item => 
    item.roles.includes(role || '')
  );

  if (!isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 z-50 lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}>
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
        <div className="fixed inset-y-0 left-0 flex w-64 flex-col bg-white dark:bg-gray-800">
          <div className="flex h-16 items-center justify-between px-4">
            <h1 className="text-xl font-bold text-primary-600 dark:text-primary-400">Детейлинг центр</h1>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-4 py-4">
            <ul className="space-y-2">
              {filteredNavigation.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <li key={item.name}>
                    <Link
                      to={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                        isActive
                          ? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-gray-100'
                      }`}
                    >
                      <item.icon className="mr-3 h-5 w-5" />
                      {item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="border-t border-gray-200 dark:border-gray-700 p-4 space-y-3">
            <button
              onClick={toggleTheme}
              className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <span>Тема</span>
              {isDarkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </button>
            <div className="flex items-center justify-between px-1">
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{username}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{role}</p>
              </div>
              <button
                onClick={() => {
                  setSidebarOpen(false);
                  logout();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                title="Выйти"
              >
                <LogOut className="h-4 w-4" />
                <span>Выйти</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className={`hidden lg:fixed lg:inset-y-0 lg:flex lg:flex-col transition-all duration-300 ${
        sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
      }`}>
        <div className="flex flex-col flex-grow bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
          <div className="flex h-16 items-center justify-between px-4">
            {!sidebarCollapsed && (
              <h1 className="text-xl font-bold text-primary-600 dark:text-primary-400">Детейлинг</h1>
            )}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 ml-auto"
              title={sidebarCollapsed ? 'Развернуть меню' : 'Свернуть меню'}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-5 w-5" />
              ) : (
                <ChevronLeft className="h-5 w-5" />
              )}
            </button>
          </div>
          <nav className="flex-1 px-4 py-4">
            <ul className="space-y-2">
              {filteredNavigation.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <li key={item.name}>
                    <Link
                      to={item.href}
                      className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                        isActive
                          ? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-gray-100'
                      } ${sidebarCollapsed ? 'justify-center' : ''}`}
                      title={sidebarCollapsed ? item.name : ''}
                    >
                      <item.icon className={`h-5 w-5 ${sidebarCollapsed ? '' : 'mr-3'}`} />
                      {!sidebarCollapsed && item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="border-t border-gray-200 dark:border-gray-700 p-4 space-y-3">
            <button
              onClick={toggleTheme}
              className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 ${
                sidebarCollapsed ? 'justify-center' : 'justify-between'
              }`}
              title={isDarkMode ? 'Светлая тема' : 'Темная тема'}
            >
              {!sidebarCollapsed && <span>Тема</span>}
              {isDarkMode ? (
                <Moon className="h-5 w-5" />
              ) : (
                <Sun className="h-5 w-5" />
              )}
            </button>
            {!sidebarCollapsed ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{username}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{role}</p>
                </div>
                <button
                  onClick={logout}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  title="Выйти"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <button
                onClick={logout}
                className="w-full flex items-center justify-center px-3 py-2 text-sm font-medium rounded-lg transition-colors text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                title="Выйти"
              >
                <LogOut className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className={`transition-all duration-300 ${
        sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
      }`}>
        {/* Top bar */}
        <div className="sticky top-0 z-40 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="flex h-16 items-center justify-between px-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="text-gray-500 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-300 lg:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Добро пожаловать, {username}
              </span>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
