import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { Calendar, Download, Filter } from 'lucide-react';
import { apiService } from '../services/api';
import { format, subDays, subMonths } from 'date-fns';
import { ru } from 'date-fns/locale';

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'];

export default function Reports() {
  const [dateRange, setDateRange] = useState({
    startDate: format(subMonths(new Date(), 1), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });

  // Fetch reports data
  const { data: revenueReport, isLoading: revenueLoading } = useQuery({
    queryKey: ['revenue', dateRange.startDate, dateRange.endDate],
    queryFn: () => apiService.getRevenueReport(dateRange.startDate, dateRange.endDate),
  });

  const { data: serviceStats, isLoading: serviceStatsLoading } = useQuery({
    queryKey: ['serviceStats', dateRange.startDate, dateRange.endDate],
    queryFn: () => apiService.getServiceStats(dateRange.startDate, dateRange.endDate),
  });

  // Prepare data for charts
  const serviceChartData = serviceStats?.map((service, index) => ({
    name: service.serviceName.length > 15 
      ? service.serviceName.substring(0, 15) + '...' 
      : service.serviceName,
    fullName: service.serviceName,
    revenue: service.totalRevenue,
    orders: service.ordersCount,
    color: COLORS[index % COLORS.length],
  })) || [];

  const revenueData = [
    { name: 'Выручка', value: revenueReport?.totalRevenue || 0 },
    { name: 'Заказы', value: revenueReport?.totalOrders || 0 },
  ];

  const quickDateRanges = [
    { label: 'Сегодня', start: format(new Date(), 'yyyy-MM-dd'), end: format(new Date(), 'yyyy-MM-dd') },
    { label: 'Вчера', start: format(subDays(new Date(), 1), 'yyyy-MM-dd'), end: format(subDays(new Date(), 1), 'yyyy-MM-dd') },
    { label: 'Последние 7 дней', start: format(subDays(new Date(), 7), 'yyyy-MM-dd'), end: format(new Date(), 'yyyy-MM-dd') },
    { label: 'Последний месяц', start: format(subMonths(new Date(), 1), 'yyyy-MM-dd'), end: format(new Date(), 'yyyy-MM-dd') },
  ];

  const handleQuickRange = (range: typeof quickDateRanges[0]) => {
    setDateRange({
      startDate: range.start,
      endDate: range.end,
    });
  };

  const exportToCSV = () => {
    if (!serviceStats) return;

    const csvContent = [
      ['Услуга', 'Количество заказов', 'Общая выручка'],
      ...serviceStats.map(service => [
        service.serviceName,
        service.ordersCount,
        service.totalRevenue
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `reports_${dateRange.startDate}_${dateRange.endDate}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Отчеты</h1>
          <p className="text-gray-600 mt-1">Аналитика и статистика 13 Детейлинг</p>
        </div>
        
        <div className="flex items-center space-x-4 mt-4 sm:mt-0">
          <button
            onClick={exportToCSV}
            disabled={!serviceStats || serviceStats.length === 0}
            className="btn btn-secondary flex items-center space-x-2"
          >
            <Download className="h-4 w-4" />
            <span>Экспорт CSV</span>
          </button>
        </div>
      </div>

      {/* Date filters */}
      <div className="card">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">Период:</span>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                className="input w-auto text-sm"
              />
              <span className="text-gray-500">—</span>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                className="input w-auto text-sm"
              />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {quickDateRanges.map((range) => (
              <button
                key={range.label}
                onClick={() => handleQuickRange(range)}
                className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Общая выручка</p>
              {revenueLoading ? (
                <div className="h-8 w-24 bg-gray-200 rounded animate-pulse mt-1"></div>
              ) : (
                <p className="text-2xl font-bold text-green-600">
                  ₽{revenueReport?.totalRevenue?.toLocaleString() || '0'}
                </p>
              )}
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <div className="h-6 w-6 text-green-600">₽</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Количество заказов</p>
              {revenueLoading ? (
                <div className="h-8 w-16 bg-gray-200 rounded animate-pulse mt-1"></div>
              ) : (
                <p className="text-2xl font-bold text-blue-600">
                  {revenueReport?.totalOrders || '0'}
                </p>
              )}
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <div className="h-6 w-6 text-blue-600">📦</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Активные услуги</p>
              {serviceStatsLoading ? (
                <div className="h-8 w-16 bg-gray-200 rounded animate-pulse mt-1"></div>
              ) : (
                <p className="text-2xl font-bold text-purple-600">
                  {serviceStats?.length || '0'}
                </p>
              )}
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <div className="h-6 w-6 text-purple-600">🔧</div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Service Revenue Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Выручка по услугам</h3>
          {serviceStatsLoading ? (
            <div className="h-80 bg-gray-100 rounded animate-pulse"></div>
          ) : serviceChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={serviceChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip 
                  formatter={(value: number) => [`₽${value.toLocaleString()}`, 'Выручка']}
                  labelFormatter={(label, payload) => {
                    const data = payload?.[0]?.payload;
                    return data?.fullName || label;
                  }}
                />
                <Bar dataKey="revenue" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-80 flex items-center justify-center text-gray-500">
              Нет данных за выбранный период
            </div>
          )}
        </div>

        {/* Service Orders Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Заказы по услугам</h3>
          {serviceStatsLoading ? (
            <div className="h-80 bg-gray-100 rounded animate-pulse"></div>
          ) : serviceChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={serviceChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip 
                  formatter={(value: number) => [value, 'Заказы']}
                  labelFormatter={(label, payload) => {
                    const data = payload?.[0]?.payload;
                    return data?.fullName || label;
                  }}
                />
                <Bar dataKey="orders" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-80 flex items-center justify-center text-gray-500">
              Нет данных за выбранный период
            </div>
          )}
        </div>
      </div>

      {/* Service distribution pie chart */}
      {serviceChartData.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Распределение услуг</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={serviceChartData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="revenue"
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                >
                  {serviceChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => [`₽${value.toLocaleString()}`, 'Выручка']} />
              </PieChart>
            </ResponsiveContainer>
            
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900">Детализация услуг</h4>
              {serviceChartData.map((service, index) => (
                <div key={service.fullName} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div className="flex items-center space-x-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: service.color }}
                    ></div>
                    <span className="text-sm text-gray-900">{service.fullName}</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    ₽{service.revenue.toLocaleString()} ({service.orders} зак.)
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
