import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Phone, Car, Calendar, DollarSign, Package, TrendingUp, MapPin } from 'lucide-react';
import { apiService } from '../services/api';
import type { Client, Order } from '../types/api';
import { OrderStatus } from '../types/api';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { formatPhoneDisplay } from '../utils/phoneFormat';

const statusLabels: Record<OrderStatus, string> = {
  [OrderStatus.Created]: 'Создан',
  [OrderStatus.InGarage]: 'В гараже',
  [OrderStatus.InProgress]: 'В работе',
  [OrderStatus.Done]: 'Выполнен',
  [OrderStatus.Taken]: 'Выдан',
};

const statusColors: Record<OrderStatus, string> = {
  [OrderStatus.Created]: 'bg-gray-100 text-gray-800',
  [OrderStatus.InGarage]: 'bg-blue-100 text-blue-800',
  [OrderStatus.InProgress]: 'bg-yellow-100 text-yellow-800',
  [OrderStatus.Done]: 'bg-green-100 text-green-800',
  [OrderStatus.Taken]: 'bg-purple-100 text-purple-800',
};

const sourceLabels: Record<string, string> = {
  'Instagram': 'Instagram',
  'Telegram': 'Telegram',
  'VK': 'VK',
  'TwoGIS': '2GIS',
  'YandexMaps': 'Яндекс Карты',
  'Avito': 'Авито',
  'Friend': 'От друга',
  'Other': 'Другое',
};

export default function ClientDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: client, isLoading: clientLoading } = useQuery<Client>({
    queryKey: ['client', id],
    queryFn: () => apiService.getClient(Number(id)),
    enabled: !!id,
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: () => apiService.getOrders(),
  });

  if (clientLoading || ordersLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">Клиент не найден</h2>
        <button onClick={() => navigate('/clients')} className="btn btn-primary">
          Вернуться к списку клиентов
        </button>
      </div>
    );
  }

  // Filter orders for this client
  const clientOrders = orders.filter(order => order.clientId === client.id);
  
  // Calculate statistics
  const totalRevenue = clientOrders.reduce((sum, order) => sum + order.totalAmount, 0);
  const totalProfit = clientOrders.reduce((sum, order) => sum + order.profit, 0);
  const completedOrders = clientOrders.filter(order => order.status === OrderStatus.Taken || order.status === OrderStatus.Done);
  
  // Get last visit date
  const lastVisit = clientOrders.length > 0 
    ? clientOrders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime())[0].orderDate
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <button
          onClick={() => navigate('/clients')}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
        >
          <ArrowLeft className="h-6 w-6 text-gray-600 dark:text-gray-400" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{client.name}</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Информация о клиенте</p>
        </div>
      </div>

      {/* Client Info Card */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Контактная информация</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {client.phoneNumber && (
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Phone className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Телефон</p>
                <p className="text-gray-900 dark:text-gray-100 font-medium">{formatPhoneDisplay(client.phoneNumber)}</p>
              </div>
            </div>
          )}

          {client.source !== undefined && client.source !== null && (
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <MapPin className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Источник</p>
                <p className="text-gray-900 dark:text-gray-100 font-medium">{sourceLabels[String(client.source)] || client.source}</p>
              </div>
            </div>
          )}

          {(client.carManufacturer || client.carModel) && (
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <Car className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Автомобиль</p>
                <p className="text-gray-900 dark:text-gray-100 font-medium">
                  {client.carManufacturer} {client.carModel}
                  {client.carColor && <span className="text-gray-500 dark:text-gray-400"> • {client.carColor}</span>}
                </p>
                {client.vehicleRegistrationPlate && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">{client.vehicleRegistrationPlate}</p>
                )}
              </div>
            </div>
          )}

          {lastVisit && (
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                <Calendar className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Последнее посещение</p>
                <p className="text-gray-900 dark:text-gray-100 font-medium">
                  {format(new Date(lastVisit), 'dd MMMM yyyy', { locale: ru })}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <Package className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Всего заказов</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{clientOrders.length}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Завершено: {completedOrders.length}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
              <DollarSign className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Общая сумма</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">₽{totalRevenue.toLocaleString()}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Средний чек: ₽{clientOrders.length > 0 ? Math.round(totalRevenue / clientOrders.length).toLocaleString() : 0}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <TrendingUp className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Прибыль</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">₽{totalProfit.toLocaleString()}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {totalRevenue > 0 ? `${Math.round((totalProfit / totalRevenue) * 100)}% маржа` : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Orders History */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">История заказов</h2>
        {clientOrders.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">У клиента пока нет заказов</p>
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
                    Дата
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Сумма
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Прибыль
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Исполнители
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Услуги
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Статус
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {clientOrders
                  .sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime())
                  .map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">#{order.id}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {format(new Date(order.orderDate), 'dd.MM.yyyy', { locale: ru })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        ₽{order.totalAmount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600 dark:text-green-400">
                        ₽{order.profit.toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        {order.workers && order.workers.length > 0 ? (
                          <div className="text-sm text-gray-900 dark:text-gray-100">
                            {order.workers.map((worker) => (
                              <div key={worker.id} className="text-xs">
                                {worker.username}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {order.services && order.services.length > 0 ? (
                          <div className="text-sm text-gray-900 dark:text-gray-100">
                            {order.services.map((service) => (
                              <div key={service.id} className="text-xs">
                                {service.serviceName}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-xs font-medium px-3 py-1 rounded-full ${statusColors[order.status]}`}>
                          {statusLabels[order.status]}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
