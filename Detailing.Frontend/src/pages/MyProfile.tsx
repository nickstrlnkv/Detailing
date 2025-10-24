import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DollarSign, Package, Car } from 'lucide-react';
import { apiService } from '../services/api';
import type { UserProfileStats } from '../types/api';
import { useAuthStore } from '../store/authStore';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

export default function MyProfile() {
  const { userId } = useAuthStore();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [appliedDateFrom, setAppliedDateFrom] = useState('');
  const [appliedDateTo, setAppliedDateTo] = useState('');

  const { data: stats, isLoading } = useQuery<UserProfileStats>({
    queryKey: ['userProfileStats', userId, appliedDateFrom, appliedDateTo],
    queryFn: () => apiService.getUserProfileStats(userId!, appliedDateFrom || undefined, appliedDateTo || undefined),
    enabled: !!userId,
  });

  const handleApplyFilter = () => {
    setAppliedDateFrom(dateFrom);
    setAppliedDateTo(dateTo);
  };

  const handleResetFilter = () => {
    setDateFrom('');
    setDateTo('');
    setAppliedDateFrom('');
    setAppliedDateTo('');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
      </div>
    );
  }

  if (!stats) {
    return <div className="text-center py-8">Не удалось загрузить данные профиля</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Мой профиль</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">{stats.username} • {stats.role}</p>
      </div>

      {/* Date Filter */}
      <div className="card">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Дата от</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="input w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Дата до</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="input w-full"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleApplyFilter}
              className="btn btn-primary"
            >
              Применить фильтр
            </button>
            <button
              onClick={handleResetFilter}
              className="btn bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
            >
              Сбросить
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <Package className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Всего заказов</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totalOrders}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
              <DollarSign className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Всего заработано</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">₽{stats.totalEarned.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Orders History */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">История заказов</h2>
        {stats.orders.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">Нет заказов за выбранный период</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    № Заказа
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Статус
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Клиент
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Дата
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Услуги
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Заработано
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {stats.orders.map((order) => {
                  const statusLabels: Record<string, string> = {
                    'Created': 'Создан',
                    'InGarage': 'В гараже',
                    'InProgress': 'В работе',
                    'Done': 'Выполнен',
                    'Taken': 'Выдан',
                  };
                  const statusColors: Record<string, string> = {
                    'Created': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
                    'InGarage': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
                    'InProgress': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
                    'Done': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
                    'Taken': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
                  };

                  return (
                    <tr key={order.orderId} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">#{order.orderId}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[order.status] || 'bg-gray-100 text-gray-800'}`}>
                          {statusLabels[order.status] || order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{order.clientName}</div>
                        {(order.carInfo || order.vehicleRegistrationPlate) && (
                          <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 dark:text-gray-400">
                            <Car className="h-3 w-3" />
                            <span>
                              {order.carInfo}
                              {order.vehicleRegistrationPlate && (
                                <span className="ml-1 font-medium">• {order.vehicleRegistrationPlate}</span>
                              )}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {format(new Date(order.orderDate), 'dd.MM.yyyy', { locale: ru })}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 dark:text-gray-100">
                          {order.services.map((service, idx) => (
                            <div key={idx} className="text-xs">{service}</div>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600 dark:text-green-400">
                        ₽{order.earnedAmount.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
