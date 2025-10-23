import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Phone, Car, Calendar, DollarSign, Package, TrendingUp, MapPin, Edit2, Plus, Trash2, X, Save } from 'lucide-react';
import { apiService } from '../services/api';
import type { Client, Order, ClientVehicle, CreateClientVehicleRequest } from '../types/api';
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
  const queryClient = useQueryClient();
  
  const [isEditingClient, setIsEditingClient] = useState(false);
  const [isAddingVehicle, setIsAddingVehicle] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<ClientVehicle | null>(null);
  const [newVehicle, setNewVehicle] = useState<CreateClientVehicleRequest>({
    carManufacturer: '',
    carModel: '',
    carColor: '',
    vehicleRegistrationPlate: '',
    isPrimary: false,
  });

  const { data: client, isLoading: clientLoading } = useQuery<Client>({
    queryKey: ['client', id],
    queryFn: () => apiService.getClient(Number(id)),
    enabled: !!id,
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: () => apiService.getOrders(),
  });

  const addVehicleMutation = useMutation({
    mutationFn: (data: CreateClientVehicleRequest) => apiService.addClientVehicle(Number(id), data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', id] });
      setIsAddingVehicle(false);
      setNewVehicle({
        carManufacturer: '',
        carModel: '',
        carColor: '',
        vehicleRegistrationPlate: '',
        isPrimary: false,
      });
    },
  });

  const updateVehicleMutation = useMutation({
    mutationFn: ({ vehicleId, data }: { vehicleId: number; data: CreateClientVehicleRequest }) =>
      apiService.updateClientVehicle(vehicleId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', id] });
      setEditingVehicle(null);
    },
  });

  const deleteVehicleMutation = useMutation({
    mutationFn: (vehicleId: number) => apiService.deleteClientVehicle(vehicleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', id] });
    },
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
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Контактная информация</h2>
          <button
            onClick={() => setIsEditingClient(!isEditingClient)}
            className="btn btn-secondary"
          >
            <Edit2 className="h-5 w-5 mr-2" />
            {isEditingClient ? 'Отмена' : 'Редактировать'}
          </button>
        </div>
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

      {/* Vehicles Section */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Автомобили</h2>
          <button
            onClick={() => setIsAddingVehicle(true)}
            className="btn btn-primary"
          >
            <Plus className="h-5 w-5 mr-2" />
            Добавить автомобиль
          </button>
        </div>

        {client.vehicles && client.vehicles.length > 0 ? (
          <div className="space-y-3">
            {client.vehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                    <Car className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-gray-900 dark:text-gray-100 font-medium">
                        {vehicle.carManufacturer} {vehicle.carModel}
                      </p>
                      {vehicle.isPrimary && (
                        <span className="text-xs bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-300 px-2 py-1 rounded">
                          Основной
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {vehicle.carColor && `${vehicle.carColor} • `}
                      {vehicle.vehicleRegistrationPlate || 'Нет номера'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditingVehicle(vehicle)}
                    className="p-2 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                    title="Редактировать"
                  >
                    <Edit2 className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm('Удалить этот автомобиль?')) {
                        deleteVehicleMutation.mutate(vehicle.id);
                      }
                    }}
                    className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    title="Удалить"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 dark:text-gray-400 text-center py-4">
            У клиента пока нет добавленных автомобилей
          </p>
        )}

        {/* Add Vehicle Modal */}
        {isAddingVehicle && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Добавить автомобиль
                </h3>
                <button onClick={() => setIsAddingVehicle(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Марка
                  </label>
                  <input
                    type="text"
                    placeholder="Например: Toyota"
                    value={newVehicle.carManufacturer}
                    onChange={(e) => setNewVehicle({ ...newVehicle, carManufacturer: e.target.value })}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Модель
                  </label>
                  <input
                    type="text"
                    placeholder="Например: Camry"
                    value={newVehicle.carModel}
                    onChange={(e) => setNewVehicle({ ...newVehicle, carModel: e.target.value })}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Цвет
                  </label>
                  <input
                    type="text"
                    placeholder="Например: Черный"
                    value={newVehicle.carColor}
                    onChange={(e) => setNewVehicle({ ...newVehicle, carColor: e.target.value })}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Гос. номер
                  </label>
                  <input
                    type="text"
                    placeholder="Например: А123БВ777"
                    value={newVehicle.vehicleRegistrationPlate}
                    onChange={(e) => setNewVehicle({ ...newVehicle, vehicleRegistrationPlate: e.target.value })}
                    className="input w-full"
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newVehicle.isPrimary}
                    onChange={(e) => setNewVehicle({ ...newVehicle, isPrimary: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Основной автомобиль</span>
                </label>
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setIsAddingVehicle(false)}
                    className="btn btn-secondary flex-1"
                  >
                    Отмена
                  </button>
                  <button
                    onClick={() => addVehicleMutation.mutate(newVehicle)}
                    disabled={!newVehicle.carManufacturer || !newVehicle.carModel}
                    className="btn btn-primary flex-1"
                  >
                    <Save className="h-5 w-5 mr-2" />
                    Сохранить
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Vehicle Modal */}
        {editingVehicle && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Редактировать автомобиль
                </h3>
                <button onClick={() => setEditingVehicle(null)} className="text-gray-400 hover:text-gray-600">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Марка
                  </label>
                  <input
                    type="text"
                    placeholder="Например: Toyota"
                    value={editingVehicle.carManufacturer}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, carManufacturer: e.target.value })}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Модель
                  </label>
                  <input
                    type="text"
                    placeholder="Например: Camry"
                    value={editingVehicle.carModel}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, carModel: e.target.value })}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Цвет
                  </label>
                  <input
                    type="text"
                    placeholder="Например: Черный"
                    value={editingVehicle.carColor}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, carColor: e.target.value })}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Гос. номер
                  </label>
                  <input
                    type="text"
                    placeholder="Например: А123БВ777"
                    value={editingVehicle.vehicleRegistrationPlate}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, vehicleRegistrationPlate: e.target.value })}
                    className="input w-full"
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingVehicle.isPrimary}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, isPrimary: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Основной автомобиль</span>
                </label>
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setEditingVehicle(null)}
                    className="btn btn-secondary flex-1"
                  >
                    Отмена
                  </button>
                  <button
                    onClick={() => {
                      updateVehicleMutation.mutate({
                        vehicleId: editingVehicle.id,
                        data: {
                          carManufacturer: editingVehicle.carManufacturer,
                          carModel: editingVehicle.carModel,
                          carColor: editingVehicle.carColor,
                          vehicleRegistrationPlate: editingVehicle.vehicleRegistrationPlate,
                          isPrimary: editingVehicle.isPrimary,
                        },
                      });
                    }}
                    disabled={!editingVehicle.carManufacturer || !editingVehicle.carModel}
                    className="btn btn-primary flex-1"
                  >
                    <Save className="h-5 w-5 mr-2" />
                    Сохранить
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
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
