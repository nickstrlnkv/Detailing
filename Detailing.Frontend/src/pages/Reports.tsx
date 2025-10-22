import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  BarChart, 
  Bar, 
  LineChart,
  Line,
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
import { Calendar, Download, Users } from 'lucide-react';
import { apiService } from '../services/api';
import type { WorkerStats, TimeSeriesDataPoint } from '../types/api';
import { UserRole } from '../types/api';
import { format, subDays, subMonths } from 'date-fns';

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'];

const roleLabels: Record<UserRole, string> = {
  [UserRole.Owner]: 'Владелец',
  [UserRole.Admin]: 'Администратор',
  [UserRole.Accountant]: 'Бухгалтер',
  [UserRole.Worker]: 'Работник',
};

// Custom Tooltip component with dark theme support
const CustomTooltip = ({ active, payload, label, formatter, labelFormatter }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3">
        {label && (
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
            {labelFormatter ? labelFormatter(label, payload) : label}
          </p>
        )}
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm text-gray-700 dark:text-gray-300">
            {entry.name && <span className="font-medium">{entry.name}: </span>}
            <span style={{ color: entry.color }}>
              {formatter ? formatter(entry.value, entry.name, entry, index, payload)[0] : entry.value}
            </span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Reports() {
  const [dateRange, setDateRange] = useState({
    startDate: format(subMonths(new Date(), 1), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });

  const [showRevenue, setShowRevenue] = useState(true);
  const [showProfit, setShowProfit] = useState(true);

  // Fetch reports data
  const { data: revenueReport, isLoading: revenueLoading } = useQuery({
    queryKey: ['revenue', dateRange.startDate, dateRange.endDate],
    queryFn: () => apiService.getRevenueReport(dateRange.startDate, dateRange.endDate),
  });

  const { data: serviceStats, isLoading: serviceStatsLoading } = useQuery({
    queryKey: ['serviceStats', dateRange.startDate, dateRange.endDate],
    queryFn: () => apiService.getServiceStats(dateRange.startDate, dateRange.endDate),
  });

  const { data: workerStats, isLoading: workerStatsLoading } = useQuery<WorkerStats[]>({
    queryKey: ['workerStats', dateRange.startDate, dateRange.endDate],
    queryFn: () => apiService.getWorkerStats(dateRange.startDate, dateRange.endDate),
  });

  const { data: timeSeriesData, isLoading: timeSeriesLoading } = useQuery<TimeSeriesDataPoint[]>({
    queryKey: ['timeSeries', dateRange.startDate, dateRange.endDate],
    queryFn: () => apiService.getTimeSeriesData(dateRange.startDate, dateRange.endDate),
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

  // Данные для круговой диаграммы выручки и прибыли
  const revenueProfitData = [
    { name: 'Выручка', value: revenueReport?.totalRevenue || 0 },
    { name: 'Прибыль', value: revenueReport?.totalProfit || 0 },
  ];

  // Данные для диаграммы работников
  const workerChartData = workerStats?.map((worker: WorkerStats, index: number) => ({
    name: worker.username,
    orders: worker.ordersCompleted,
    earned: worker.totalEarned,
    color: COLORS[index % COLORS.length],
  })) || [];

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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Отчеты</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Аналитика и статистика 13 Детейлинг</p>
        </div>
        
        <div className="flex items-center space-x-4 mt-4 sm:mt-0">
          <button
            onClick={exportToCSV}
            disabled={!serviceStats || serviceStats.length === 0}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 transition-colors"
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
              <Calendar className="h-5 w-5 text-gray-400 dark:text-gray-500" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Период:</span>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                className="input w-auto text-sm"
              />
              <span className="text-gray-500 dark:text-gray-400">—</span>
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
                className="px-3 py-1 text-xs bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-gray-100 rounded-full transition-colors"
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Общая выручка</p>
              {revenueLoading ? (
                <div className="h-8 w-24 bg-gray-200 rounded animate-pulse mt-1"></div>
              ) : (
                <p className="text-2xl font-bold text-green-600">
                  ₽{revenueReport?.totalRevenue?.toLocaleString() || '0'}
                </p>
              )}
            </div>
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
              <div className="h-6 w-6 text-green-600 dark:text-green-400">💸</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Чистая прибыль</p>
              {revenueLoading ? (
                <div className="h-8 w-24 bg-gray-200 rounded animate-pulse mt-1"></div>
              ) : (
                <p className="text-2xl font-bold text-blue-600">
                  ₽{revenueReport?.totalProfit?.toLocaleString() || '0'}
                </p>
              )}
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <div className="h-6 w-6 text-blue-600 dark:text-blue-400">💰</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Количество заказов</p>
              {revenueLoading ? (
                <div className="h-8 w-16 bg-gray-200 rounded animate-pulse mt-1"></div>
              ) : (
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {revenueReport?.totalOrders || '0'}
                </p>
              )}
            </div>
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <div className="h-6 w-6 text-purple-600 dark:text-purple-400">📦</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Активных работников</p>
              {workerStatsLoading ? (
                <div className="h-8 w-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mt-1"></div>
              ) : (
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {workerStats?.length || '0'}
                </p>
              )}
            </div>
            <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-lg">
              <Users className="h-6 w-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Time Series Chart */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Динамика выручки и прибыли</h3>
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showRevenue}
                onChange={(e) => setShowRevenue(e.target.checked)}
                className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Выручка</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showProfit}
                onChange={(e) => setShowProfit(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Прибыль</span>
            </label>
          </div>
        </div>
        {timeSeriesLoading ? (
          <div className="h-80 bg-gray-100 dark:bg-gray-700 rounded animate-pulse"></div>
        ) : timeSeriesData && timeSeriesData.length > 0 ? (
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={timeSeriesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="date" 
                tickFormatter={(date) => format(new Date(date), 'dd.MM')}
              />
              <YAxis />
              <Tooltip 
                content={<CustomTooltip />}
                formatter={(value: number) => [`₽${value.toLocaleString()}`, '']}
                labelFormatter={(label) => format(new Date(label), 'dd.MM.yyyy')}
              />
              <Legend />
              {showRevenue && (
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  name="Выручка"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              )}
              {showProfit && (
                <Line 
                  type="monotone" 
                  dataKey="profit" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  name="Прибыль"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-80 flex items-center justify-center text-gray-500">
            Нет данных за выбранный период
          </div>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Service Revenue Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Выручка по услугам</h3>
          {serviceStatsLoading ? (
            <div className="h-80 bg-gray-100 dark:bg-gray-700 rounded animate-pulse"></div>
          ) : serviceChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={serviceChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip 
                  content={<CustomTooltip />}
                  formatter={(value: number) => [`₽${value.toLocaleString()}`, 'Выручка']}
                  labelFormatter={(label, payload) => {
                    const data = payload?.[0]?.payload;
                    return data?.fullName || label;
                  }}
                />
                <Bar dataKey="revenue" name="Выручка" fill="#3b82f6" />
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
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Заказы по услугам</h3>
          {serviceStatsLoading ? (
            <div className="h-80 bg-gray-100 rounded animate-pulse"></div>
          ) : serviceChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={serviceChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip 
                  content={<CustomTooltip />}
                  formatter={(value: number) => [value, 'Заказы']}
                  labelFormatter={(label, payload) => {
                    const data = payload?.[0]?.payload;
                    return data?.fullName || label;
                  }}
                />
                <Bar dataKey="orders" name="Заказы" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-80 flex items-center justify-center text-gray-500">
              Нет данных за выбранный период
            </div>
          )}
        </div>
      </div>

      {/* Revenue vs Profit Pie Chart */}
      {revenueProfitData.some(d => d.value > 0) && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Выручка и прибыль за период</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={revenueProfitData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, value }) => `${name}: ₽${value.toLocaleString()}`}
                >
                  <Cell fill="#10b981" />
                  <Cell fill="#3b82f6" />
                </Pie>
                <Tooltip content={<CustomTooltip />} formatter={(value: number) => [`₽${value.toLocaleString()}`]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            
            <div className="space-y-4">
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-4 h-4 rounded-full bg-green-500"></div>
                  <span className="font-medium text-gray-900 dark:text-gray-100">Выручка</span>
                </div>
                <p className="text-2xl font-bold text-green-600">
                  ₽{revenueReport?.totalRevenue?.toLocaleString() || '0'}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Общая сумма от всех заказов
                </p>
              </div>
              
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-4 h-4 rounded-full bg-blue-500"></div>
                  <span className="font-medium text-gray-900 dark:text-gray-100">Прибыль</span>
                </div>
                <p className="text-2xl font-bold text-blue-600">
                  ₽{revenueReport?.totalProfit?.toLocaleString() || '0'}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  После вычета расходов и комиссий
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Worker Statistics */}
      {workerChartData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Worker Orders Chart */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Заказы по работникам</h3>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={workerChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip content={<CustomTooltip />} formatter={(value: number) => [value, 'Заказы']} />
                <Bar dataKey="orders" name="Заказы" fill="#8b5cf6" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Worker Earnings Chart */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Заработок работников</h3>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={workerChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip content={<CustomTooltip />} formatter={(value: number) => [`₽${value.toLocaleString()}`, 'Заработано']} />
                <Bar dataKey="earned" name="Заработано" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Worker Details Table */}
      {workerStats && workerStats.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Детальная статистика работников</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Работник
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Роль
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Заказов выполнено
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Всего заработано
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Средний заработок
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {workerStats.map((worker) => (
                  <tr key={worker.userId} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                          <Users className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {worker.username}{worker.name ? ` (${worker.name})` : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {roleLabels[worker.role as UserRole] || worker.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {worker.ordersCompleted}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600 dark:text-green-400">
                      ₽{worker.totalEarned.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      ₽{worker.averageEarningPerOrder.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Service distribution pie chart */}
      {serviceChartData.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Распределение услуг</h3>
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
                <Tooltip content={<CustomTooltip />} formatter={(value: number) => [`₽${value.toLocaleString()}`, 'Выручка']} />
              </PieChart>
            </ResponsiveContainer>
            
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900 dark:text-gray-100">Детализация услуг</h4>
              {serviceChartData.map((service) => (
                <div key={service.fullName} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
                  <div className="flex items-center space-x-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: service.color }}
                    ></div>
                    <span className="text-sm text-gray-900 dark:text-gray-100">{service.fullName}</span>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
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
