import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { 
  DollarSign, 
  ShoppingCart, 
  Users,
  Calendar,
  Package,
  Wrench
} from 'lucide-react';
import { apiService } from '../services/api';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

export default function Dashboard() {
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState({
    startDate: format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });

  // Fetch revenue report
  const { data: revenueReport, isLoading: revenueLoading } = useQuery({
    queryKey: ['revenue', dateRange.startDate, dateRange.endDate],
    queryFn: () => apiService.getRevenueReport(dateRange.startDate, dateRange.endDate),
  });

  // Fetch service stats
  const { data: serviceStats, isLoading: serviceStatsLoading } = useQuery({
    queryKey: ['serviceStats', dateRange.startDate, dateRange.endDate],
    queryFn: () => apiService.getServiceStats(dateRange.startDate, dateRange.endDate),
  });

  const stats = [
    {
      name: 'Общая выручка',
      value: revenueReport?.totalRevenue ? `₽${revenueReport.totalRevenue.toLocaleString()}` : '₽0',
      icon: DollarSign,
      color: 'bg-green-500',
      loading: revenueLoading,
    },
    {
      name: 'Количество заказов',
      value: revenueReport?.totalOrders?.toString() || '0',
      icon: ShoppingCart,
      color: 'bg-blue-500',
      loading: revenueLoading,
    },
    {
      name: 'Популярные услуги',
      value: serviceStats?.length?.toString() || '0',
      icon: Wrench,
      color: 'bg-purple-500',
      loading: serviceStatsLoading,
    },
    {
      name: 'Период отчета',
      value: `${format(new Date(dateRange.startDate), 'dd.MM.yyyy', { locale: ru })} - ${format(new Date(dateRange.endDate), 'dd.MM.yyyy', { locale: ru })}`,
      icon: Calendar,
      color: 'bg-orange-500',
      loading: false,
    },
  ];

  const topServices = serviceStats?.slice(0, 5) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Обзор деятельности 13 Детейлинг</p>
        </div>
        
        {/* Date range selector */}
        <div className="flex items-center space-x-4 mt-4 sm:mt-0">
          <div className="flex items-center space-x-2">
            <label htmlFor="startDate" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              С:
            </label>
            <input
              id="startDate"
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
              className="input w-auto text-sm"
            />
          </div>
          <div className="flex items-center space-x-2">
            <label htmlFor="endDate" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              По:
            </label>
            <input
              id="endDate"
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
              className="input w-auto text-sm"
            />
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.name} className="card">
            <div className="flex items-center">
              <div className={`flex-shrink-0 p-3 rounded-lg ${stat.color}`}>
                <stat.icon className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{stat.name}</p>
                {stat.loading ? (
                  <div className="h-6 w-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mt-1"></div>
                ) : (
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stat.value}</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Top services */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Топ услуг</h3>
          {serviceStatsLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-3">
                  <div className="h-4 w-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse flex-1"></div>
                </div>
              ))}
            </div>
          ) : topServices.length > 0 ? (
            <div className="space-y-3">
              {topServices.map((service: any, index: number) => (
                <div key={service.serviceName} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                      <span className="text-xs font-medium text-primary-600 dark:text-primary-400">{index + 1}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{service.serviceName}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{service.ordersCount} заказов</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      ₽{service.totalRevenue.toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">Нет данных за выбранный период</p>
          )}
        </div>

        {/* Quick actions */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Быстрые действия</h3>
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => navigate('/orders')}
              className="btn btn-primary p-4 text-center"
            >
              <ShoppingCart className="h-6 w-6 mx-auto mb-2" />
              <span className="text-sm">Новый заказ</span>
            </button>
            <button 
              onClick={() => navigate('/clients')}
              className="p-4 text-center bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex flex-col items-center"
            >
              <Users className="h-6 w-6 mx-auto mb-2" />
              <span className="text-sm">Новый клиент</span>
            </button>
            <button 
              onClick={() => navigate('/services')}
              className="p-4 text-center bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex flex-col items-center"
            >
              <Wrench className="h-6 w-6 mx-auto mb-2" />
              <span className="text-sm">Добавить услугу</span>
            </button>
            <button 
              onClick={() => navigate('/inventory')}
              className="p-4 text-center bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex flex-col items-center"
            >
              <Package className="h-6 w-6 mx-auto mb-2" />
              <span className="text-sm">Добавить товар</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
