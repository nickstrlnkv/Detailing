import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Trash2, ShoppingCart, User, DollarSign, Calendar, X, UserPlus, Check, Edit, Car } from 'lucide-react';
import { apiService } from '../services/api';
import type { Order, Service, User as UserType, Client, CreateClientRequest, ClientVehicle } from '../types/api';
import { OrderStatus, ClientSource } from '../types/api';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { formatPhoneDisplay, formatPhoneInput, normalizePhone } from '../utils/phoneFormat';

const statusColors: Record<OrderStatus, string> = {
  [OrderStatus.Created]: 'bg-gray-100 text-gray-800',
  [OrderStatus.InGarage]: 'bg-blue-100 text-blue-800',
  [OrderStatus.InProgress]: 'bg-yellow-100 text-yellow-800',
  [OrderStatus.Done]: 'bg-green-100 text-green-800',
  [OrderStatus.Taken]: 'bg-purple-100 text-purple-800',
};

const statusLabels: Record<OrderStatus, string> = {
  [OrderStatus.Created]: 'Создан',
  [OrderStatus.InGarage]: 'В гараже',
  [OrderStatus.InProgress]: 'В работе',
  [OrderStatus.Done]: 'Выполнен',
  [OrderStatus.Taken]: 'Выдан',
};

const unitLabels: Record<string, string> = {
  'Piece': 'шт',
  'Milliliters': 'мл',
  'Liter': 'л',
  'Gram': 'г',
  'Kilogram': 'кг',
  'Meter': 'м',
  'Set': 'компл',
};

interface OrderServiceItem {
  serviceId: number;
  useBasePrice: boolean;
  customPrice: string;
}

export default function Orders() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isNewClient, setIsNewClient] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
  const [clientVehicles, setClientVehicles] = useState<ClientVehicle[]>([]);
  const [clientSearchQuery, setClientSearchQuery] = useState('');
  const [selectedWorkers, setSelectedWorkers] = useState<number[]>([]);
  const [orderServices, setOrderServices] = useState<OrderServiceItem[]>([]);
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [inventoryUsages, setInventoryUsages] = useState<{inventoryItemId: number; quantity: string}[]>([]);
  const [selectedPaymentType, setSelectedPaymentType] = useState<string>('Cash');
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [orderToRate, setOrderToRate] = useState<Order | null>(null);
  const [workerRatings, setWorkerRatings] = useState<{workerId: number; rating: number; comment: string}[]>([]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [orderToEdit, setOrderToEdit] = useState<Order | null>(null);
  const [editInventoryUsages, setEditInventoryUsages] = useState<{inventoryItemId: number; quantity: string}[]>([]);
  const [editPaymentType, setEditPaymentType] = useState<string>('Cash');
  const [editSelectedWorkers, setEditSelectedWorkers] = useState<number[]>([]);
  const [editWorkerCommissions, setEditWorkerCommissions] = useState<{[userId: number]: number}>({});
  const [editWorkerPaymentTypes, setEditWorkerPaymentTypes] = useState<{[userId: number]: string}>({});
  const [editWorkerFixedAmounts, setEditWorkerFixedAmounts] = useState<{[userId: number]: number}>({});
  const [editServices, setEditServices] = useState<OrderServiceItem[]>([]);
  const [editManualConsumablesCost, setEditManualConsumablesCost] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const itemsPerPage = 10;
  const queryClient = useQueryClient();

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: () => apiService.getOrders(),
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ['clients'],
    queryFn: () => apiService.getClients(),
  });

  const { data: services = [] } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: () => apiService.getServices(),
  });

  const { data: users = [] } = useQuery<UserType[]>({
    queryKey: ['users'],
    queryFn: () => apiService.getUsers(),
  });

  const { data: inventory = [] } = useQuery({
    queryKey: ['inventory'],
    queryFn: () => apiService.getInventoryItems(),
  });

  const { data: balances = [] } = useQuery({
    queryKey: ['balances'],
    queryFn: () => apiService.getBalances(),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) =>
      apiService.updateOrder(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiService.deleteOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  const createClientMutation = useMutation({
    mutationFn: (data: CreateClientRequest) => apiService.createClient(data),
    onSuccess: (newClient) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setSelectedClientId(newClient.id);
      setIsNewClient(false);
    },
    onError: (error) => {
      console.error('Ошибка при создании клиента:', error);
      alert('Ошибка при создании клиента. Проверьте консоль для деталей.');
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiService.createOrder(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      resetModal();
    },
    onError: (error) => {
      console.error('Ошибка при создании заказа:', error);
      alert('Ошибка при создании заказа. Проверьте консоль для деталей.');
    },
  });

  const resetModal = () => {
    setIsModalOpen(false);
    setIsNewClient(false);
    setSelectedClientId(null);
    setSelectedVehicleId(null);
    setClientVehicles([]);
    setClientSearchQuery('');
    setSelectedWorkers([]);
    setOrderServices([]);
    if (phoneInputRef.current) {
      phoneInputRef.current.value = '';
    }
  };

  useEffect(() => {
    if (isNewClient && phoneInputRef.current) {
      phoneInputRef.current.value = '';
    }
  }, [isNewClient]);

  // Фильтрация клиентов по поисковому запросу
  const filteredClients = clients.filter((client) => {
    if (!clientSearchQuery) return true;
    const query = clientSearchQuery.toLowerCase();
    return (
      client.name.toLowerCase().includes(query) ||
      client.phoneNumber?.toLowerCase().includes(query) ||
      client.carManufacturer?.toLowerCase().includes(query) ||
      client.carModel?.toLowerCase().includes(query) ||
      client.vehicleRegistrationPlate?.toLowerCase().includes(query)
    );
  });

  const addService = () => {
    setOrderServices([...orderServices, { serviceId: 0, useBasePrice: true, customPrice: '' }]);
  };

  const removeService = (index: number) => {
    setOrderServices(orderServices.filter((_, i) => i !== index));
  };

  const updateService = (index: number, field: keyof OrderServiceItem, value: any) => {
    const updated = [...orderServices];
    updated[index] = { ...updated[index], [field]: value };
    setOrderServices(updated);
  };

  const toggleWorker = (workerId: number) => {
    setSelectedWorkers(prev =>
      prev.includes(workerId)
        ? prev.filter(id => id !== workerId)
        : [...prev, workerId]
    );
  };

  const addEditService = () => {
    setEditServices([...editServices, { serviceId: 0, useBasePrice: true, customPrice: '' }]);
  };

  const removeEditService = (index: number) => {
    setEditServices(editServices.filter((_, i) => i !== index));
  };

  const updateEditService = (index: number, field: keyof OrderServiceItem, value: any) => {
    const updated = [...editServices];
    updated[index] = { ...updated[index], [field]: value };
    setEditServices(updated);
  };

  const addInventoryUsage = () => {
    setInventoryUsages([...inventoryUsages, { inventoryItemId: 0, quantity: '' }]);
  };

  const removeInventoryUsage = (index: number) => {
    setInventoryUsages(inventoryUsages.filter((_, i) => i !== index));
  };

  const updateInventoryUsage = (index: number, field: 'inventoryItemId' | 'quantity', value: any) => {
    const updated = [...inventoryUsages];
    updated[index] = { ...updated[index], [field]: value };
    setInventoryUsages(updated);
  };

  const handleInventorySubmit = async () => {
    if (!selectedOrderId) return;

    // Валидация
    if (inventoryUsages.length > 0) {
      const hasInvalidItems = inventoryUsages.some(
        item => item.inventoryItemId === 0 || !item.quantity || parseFloat(item.quantity) <= 0
      );
      
      if (hasInvalidItems) {
        alert('Пожалуйста, заполните все поля расходников корректно');
        return;
      }
    }

    try {
      // Всегда отправляем данные о расходниках (даже если список пустой)
      // чтобы сервер рассчитал прибыль и обновил статус
      await apiService.addInventoryToOrder(selectedOrderId, {
        inventoryUsages: inventoryUsages.map(item => ({
          inventoryItemId: item.inventoryItemId,
          quantity: parseFloat(item.quantity)
        })),
        paymentType: selectedPaymentType
      });

      // Обновляем список заказов
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      
      // После сохранения расходников, открываем модальное окно оценки
      const order = orders.find(o => o.id === selectedOrderId);
      if (order && order.workers && order.workers.length > 0) {
        setOrderToRate(order);
        setWorkerRatings(order.workers.map(w => ({ workerId: w.userId, rating: 0, comment: '' })));
        setIsInventoryModalOpen(false);
        setIsRatingModalOpen(true);
      } else {
        // Если нет работников, просто закрываем модальное окно
        setIsInventoryModalOpen(false);
        setSelectedOrderId(null);
      }
      
      setInventoryUsages([]);
      setSelectedPaymentType('Cash');
    } catch (error) {
      console.error('Ошибка при добавлении расходников:', error);
      alert('Ошибка при добавлении расходников. Проверьте консоль для деталей.');
    }
  };

  const filteredOrders = orders
    .filter((order) => {
      const matchesSearch =
        order.id.toString().includes(searchQuery) ||
        order.clientName?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      
      // Date filter
      let matchesDate = true;
      if (dateFrom || dateTo) {
        const orderDate = new Date(order.orderDate);
        if (dateFrom) {
          const fromDate = new Date(dateFrom);
          fromDate.setHours(0, 0, 0, 0);
          matchesDate = matchesDate && orderDate >= fromDate;
        }
        if (dateTo) {
          const toDate = new Date(dateTo);
          toDate.setHours(23, 59, 59, 999);
          matchesDate = matchesDate && orderDate <= toDate;
        }
      }
      
      return matchesSearch && matchesStatus && matchesDate;
    })
    .sort((a, b) => b.id - a.id);

  // Pagination
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedOrders = filteredOrders.slice(startIndex, endIndex);

  // Reset to first page when filters change
  const handleFilterChange = () => {
    setCurrentPage(1);
  };

  const handleStatusChange = (orderId: number, newStatus: OrderStatus, currentStatus: OrderStatus) => {
    // Если меняем на "Выполнен", открываем модальное окно для добавления расходников
    if (newStatus === OrderStatus.Done && currentStatus !== OrderStatus.Done) {
      setSelectedOrderId(orderId);
      setIsInventoryModalOpen(true);
    } else {
      updateStatusMutation.mutate({ id: orderId, status: newStatus });
    }
  };

  const handleRatingSubmit = async () => {
    if (!orderToRate) return;

    // Проверяем, что все оценки проставлены
    const hasUnratedWorkers = workerRatings.some(r => r.rating === 0);
    if (hasUnratedWorkers) {
      alert('Пожалуйста, поставьте оценку всем работникам');
      return;
    }

    try {
      // Сохраняем оценки для каждого работника
      await Promise.all(
        workerRatings.map(rating =>
          apiService.createWorkerRating({
            orderId: orderToRate.id,
            workerId: rating.workerId,
            rating: rating.rating,
            comment: rating.comment || undefined
          })
        )
      );

      // Закрываем модальное окно и сбрасываем состояние
      setIsRatingModalOpen(false);
      setOrderToRate(null);
      setWorkerRatings([]);
      setSelectedOrderId(null);
      
      alert('Оценки успешно сохранены!');
    } catch (error) {
      console.error('Ошибка при сохранении оценок:', error);
      alert('Ошибка при сохранении оценок. Возможно, оценки уже были поставлены.');
    }
  };

  const handleDelete = (id: number) => {
    if (window.confirm('Вы уверены, что хотите удалить этот заказ?')) {
      deleteMutation.mutate(id);
    }
  };

  const totalStats = {
    total: orders.length,
    totalAmount: orders.reduce((sum, order) => sum + order.totalAmount, 0),
    totalProfit: orders.reduce((sum, order) => sum + order.profit, 0),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Заказы</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Управление заказами</p>
        </div>
        <button 
          onClick={() => {
            setIsModalOpen(true);
          }}
          className="btn btn-primary mt-4 sm:mt-0"
        >
          <Plus className="h-5 w-5 mr-2" />
          Создать заказ
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <ShoppingCart className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Всего заказов</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{totalStats.total}</p>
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
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">₽{totalStats.totalAmount.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <DollarSign className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Общая прибыль</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">₽{totalStats.totalProfit.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Поиск по номеру заказа или клиенту..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                handleFilterChange();
              }}
              className="input pl-10 w-full"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as OrderStatus | 'all');
              handleFilterChange();
            }}
            className="input"
          >
            <option value="all">Все статусы</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <div>
            <input
              type="date"
              placeholder="Дата от"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                handleFilterChange();
              }}
              className="input w-full"
            />
          </div>

          <div>
            <input
              type="date"
              placeholder="Дата до"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                handleFilterChange();
              }}
              className="input w-full"
            />
          </div>
        </div>
      </div>

      {/* Orders list */}
      <div className="card">
        {isLoading ? (
          <div className="text-center py-8">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">Заказы не найдены</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Действия
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    № Заказа
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Дата создания
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Дата выполнения
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-64">
                    Автомобиль
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Статус
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Услуги
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Сумма
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Амортизация
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Расходники
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Исполнители
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Зарплата
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Прибыль
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {paginatedOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    {/* Actions */}
                    <td className="px-6 py-4 whitespace-nowrap text-left text-sm font-medium">
                      <div className="flex items-center justify-start space-x-2">
                        <button
                          onClick={() => {
                            setOrderToEdit(order);
                            setEditPaymentType(order.paymentType || 'Cash');
                            // Don't load existing inventory - keep edit list empty to avoid duplication
                            setEditInventoryUsages([]);
                            // Don't load existing services - keep edit list empty to avoid duplication
                            setEditServices([]);
                            // Load existing workers
                            setEditSelectedWorkers(order.workers?.map(w => w.userId) || []);
                            // Load existing worker commissions
                            const commissions: {[userId: number]: number} = {};
                            const paymentTypes: {[userId: number]: string} = {};
                            const fixedAmounts: {[userId: number]: number} = {};
                            order.workers?.forEach(w => {
                              if (w.commissionPercent) {
                                commissions[w.userId] = w.commissionPercent;
                              }
                              paymentTypes[w.userId] = w.paymentType || 'Percent';
                              if (w.fixedAmount) {
                                fixedAmounts[w.userId] = w.fixedAmount;
                              }
                            });
                            setEditWorkerCommissions(commissions);
                            setEditWorkerPaymentTypes(paymentTypes);
                            setEditWorkerFixedAmounts(fixedAmounts);
                            setEditManualConsumablesCost('');
                            setIsEditModalOpen(true);
                          }}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                          title="Редактировать"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(order.id)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                          title="Удалить"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                    {/* Order Number */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">#{order.id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <Calendar className="h-4 w-4 mr-2" />
                        {order.orderDate ? format(new Date(order.orderDate), 'dd.MM.yyyy', { locale: ru }) : '-'}
                      </div>
                    </td>
                    {/* Completed Date */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      {order.completedAt ? (
                        <div className="flex items-center text-sm text-green-600 dark:text-green-400">
                          <Calendar className="h-4 w-4 mr-2" />
                          {format(new Date(order.completedAt), 'dd.MM.yyyy HH:mm', { locale: ru })}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">—</span>
                      )}
                    </td>
                    {/* Vehicle */}
                    <td className="px-6 py-4">
                      <div className="flex flex-col space-y-1">
                        <div className="flex items-center text-sm font-medium text-gray-900 dark:text-gray-100">
                          <User className="h-4 w-4 mr-2 text-gray-400" />
                          {order.clientName || `ID: ${order.clientId}`}
                        </div>
                        {(order.carManufacturer || order.carModel || order.carColor || order.vehicleRegistrationPlate) && (
                          <div className="flex items-start text-xs text-gray-500 dark:text-gray-400">
                            <Car className="h-3.5 w-3.5 mr-2 mt-0.5 flex-shrink-0" />
                            <div>
                              {order.carManufacturer && order.carModel 
                                ? `${order.carManufacturer} ${order.carModel}` 
                                : order.carManufacturer || order.carModel || ''}
                              {order.carColor && ` • ${order.carColor}`}
                              {order.vehicleRegistrationPlate && ` • ${order.vehicleRegistrationPlate}`}
                              {!order.carManufacturer && !order.carModel && !order.carColor && order.vehicleRegistrationPlate && order.vehicleRegistrationPlate}
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                    {/* Status */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus, order.status)}
                        className={`text-xs font-medium px-3 py-1 rounded-full border-0 ${
                          statusColors[order.status]
                        }`}
                      >
                        {Object.entries(statusLabels).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    {/* Services */}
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
                    {/* Total Amount */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      ₽{order.totalAmount.toLocaleString()}
                    </td>
                    {/* Overhead */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      ₽{(order.overheadAmount || 0).toLocaleString()}
                    </td>
                    {/* Inventory Cost */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600 dark:text-red-400">
                      ₽{order.totalCost.toLocaleString()}
                    </td>
                    {/* Workers */}
                    <td className="px-6 py-4">
                      {order.workers && order.workers.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {order.workers.map((worker) => (
                            <div
                              key={worker.id}
                              className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                            >
                              <span className="font-semibold">
                                {worker.username}
                                {worker.name && <span className="font-normal"> ({worker.name})</span>}
                              </span>
                              {worker.commissionPercent !== undefined && worker.commissionPercent !== null && (
                                <span className="ml-1.5 text-blue-600 dark:text-blue-400 font-bold">
                                  {worker.commissionPercent}%
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    {/* Worker Salary */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-orange-600 dark:text-orange-400">
                      ₽{order.workerSalary.toLocaleString()}
                    </td>
                    {/* Profit */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600 dark:text-green-400">
                      ₽{order.profit.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredOrders.length > itemsPerPage && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-700">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              Показано {startIndex + 1}-{Math.min(endIndex, filteredOrders.length)} из {filteredOrders.length}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Назад
              </button>
              <div className="flex space-x-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1 rounded-lg ${
                      currentPage === page
                        ? 'bg-primary-600 text-white'
                        : 'border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Вперед
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Order Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Создать заказ</h2>
                <button
                  onClick={resetModal}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const formDataClient = new FormData(e.currentTarget);

                  // Handle client creation if new client
                  if (isNewClient) {
                    const rawPhone = formDataClient.get('clientPhone') as string;
                    const sourceValue = formDataClient.get('source') as string;
                    const clientData: CreateClientRequest = {
                      name: formDataClient.get('clientName') as string,
                      phoneNumber: rawPhone ? normalizePhone(rawPhone) : undefined,
                      carManufacturer: formDataClient.get('carManufacturer') as string || undefined,
                      carModel: formDataClient.get('carModel') as string || undefined,
                      carColor: formDataClient.get('carColor') as string || undefined,
                      vehicleRegistrationPlate: formDataClient.get('vehicleRegistrationPlate') as string || undefined,
                      source: sourceValue ? parseInt(sourceValue) as ClientSource : undefined,
                    };
                    createClientMutation.mutate(clientData);
                    return;
                  }

                  // Validate selections
                  if (!selectedClientId) {
                    alert('Пожалуйста, выберите клиента');
                    return;
                  }

                  if (orderServices.length === 0) {
                    alert('Пожалуйста, добавьте хотя бы одну услугу');
                    return;
                  }

                  // Prepare order data
                  const formData = new FormData(e.currentTarget);
                  const overheadAmount = formData.get('overheadAmount') as string;
                  
                  const orderData = {
                    clientId: selectedClientId,
                    vehicleId: selectedVehicleId ?? null,
                    services: orderServices.map(s => ({
                      serviceId: s.serviceId,
                      customPrice: s.useBasePrice ? null : parseFloat(s.customPrice) || null
                    })),
                    workerIds: selectedWorkers.length > 0 ? selectedWorkers : undefined,
                    overheadAmount: overheadAmount ? parseFloat(overheadAmount) : undefined
                  };

                  console.log('Creating order with data:', orderData);
                  createMutation.mutate(orderData);
                }}
                className="space-y-6"
              >
                {/* Client Section */}
                <div className="border-b pb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Клиент</h3>
                  
                  {!isNewClient ? (
                    <div className="space-y-3">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Введите имя, телефон, марку авто или номер..."
                          value={clientSearchQuery}
                          onChange={(e) => setClientSearchQuery(e.target.value)}
                          className="input w-full pl-10"
                          required={!selectedClientId}
                        />
                        
                        {/* Выпадающий список клиентов */}
                        {clientSearchQuery && (
                          <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                            {filteredClients.length > 0 ? (
                              filteredClients.map((client) => (
                                <button
                                  key={client.id}
                                  type="button"
                                  onClick={async () => {
                                    setSelectedClientId(client.id);
                                    setClientSearchQuery(''); // Clear search to show selected client
                                    // Load client vehicles
                                    try {
                                      const vehicles = await apiService.getClientVehicles(client.id);
                                      console.log('Loaded vehicles for client:', client.id, vehicles);
                                      setClientVehicles(vehicles);
                                      // Auto-select primary vehicle if exists
                                      const primaryVehicle = vehicles.find((v: ClientVehicle) => v.isPrimary);
                                      if (primaryVehicle) {
                                        setSelectedVehicleId(primaryVehicle.id);
                                      } else if (vehicles.length > 0) {
                                        setSelectedVehicleId(vehicles[0].id);
                                      } else {
                                        setSelectedVehicleId(null);
                                      }
                                    } catch (error) {
                                      console.error('Error loading vehicles:', error);
                                      setClientVehicles([]);
                                      setSelectedVehicleId(null);
                                    }
                                  }}
                                  className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-600 border-b border-gray-100 dark:border-gray-600 last:border-b-0 transition-colors"
                                >
                                  <div className="flex flex-col">
                                    <span className="font-medium text-gray-900 dark:text-gray-100">{client.name}</span>
                                    <div className="flex flex-wrap gap-2 mt-1 text-sm text-gray-600 dark:text-gray-400">
                                      {client.phoneNumber && (
                                        <span>📞 {formatPhoneDisplay(client.phoneNumber)}</span>
                                      )}
                                      {client.carManufacturer && client.carModel && (
                                        <span>🚗 {client.carManufacturer} {client.carModel}</span>
                                      )}
                                      <span className="font-mono bg-gray-100 dark:bg-gray-600 px-2 py-0.5 rounded">
                                        {client.vehicleRegistrationPlate || 'Нет номера'}
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              ))
                            ) : (
                              <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 text-center">
                                Клиенты не найдены
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      
                      {/* Показываем выбранного клиента */}
                      {selectedClientId && !clientSearchQuery && (
                        <div className="space-y-3">
                          <div className="bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-lg p-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium text-primary-900 dark:text-primary-300">
                                  Выбран клиент: {clients.find(c => c.id === selectedClientId)?.name}
                                </p>
                                <p className="text-xs text-primary-700 dark:text-primary-400 mt-1">
                                  {formatPhoneDisplay(clients.find(c => c.id === selectedClientId)?.phoneNumber)}
                                  {` • ${clients.find(c => c.id === selectedClientId)?.vehicleRegistrationPlate || 'Нет номера'}`}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedClientId(null);
                                  setSelectedVehicleId(null);
                                  setClientVehicles([]);
                                  setClientSearchQuery('');
                                }}
                                className="text-primary-600 hover:text-primary-800"
                              >
                                <X className="h-5 w-5" />
                              </button>
                            </div>
                          </div>

                          {/* Vehicle Selection */}
                          {clientVehicles.length > 0 && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Выберите автомобиль
                              </label>
                              <select
                                value={selectedVehicleId || ''}
                                onChange={(e) => setSelectedVehicleId(e.target.value ? parseInt(e.target.value) : null)}
                                className="input w-full"
                              >
                                <option value="">Не указан</option>
                                {clientVehicles.map((vehicle) => (
                                  <option key={vehicle.id} value={vehicle.id}>
                                    {vehicle.isPrimary && '⭐ '}
                                    {vehicle.carManufacturer} {vehicle.carModel}
                                    {vehicle.carColor && ` (${vehicle.carColor})`}
                                    {vehicle.vehicleRegistrationPlate && ` - ${vehicle.vehicleRegistrationPlate}`}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      )}
                      
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewClient(true);
                          setClientSearchQuery('');
                          setSelectedClientId(null);
                        }}
                        className="w-full px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center justify-center"
                      >
                        <UserPlus className="h-4 w-4 mr-2" />
                        Добавить нового клиента
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mb-3">
                        <p className="text-sm text-blue-800 dark:text-blue-300">Заполните данные нового клиента</p>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Имя клиента *
                          </label>
                          <input
                            name="clientName"
                            type="text"
                            required
                            className="input w-full"
                            placeholder="Иван Иванов"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Телефон
                          </label>
                          <input
                            ref={phoneInputRef}
                            name="clientPhone"
                            type="tel"
                            onKeyDown={(e) => {
                              // Разрешаем навигацию и управляющие клавиши
                              if (e.key === 'Backspace' || e.key === 'Delete' || 
                                  e.key === 'ArrowLeft' || e.key === 'ArrowRight' ||
                                  e.key === 'Tab' || e.key === 'Home' || e.key === 'End') {
                                return;
                              }
                              // Разрешаем Ctrl/Cmd комбинации
                              if (e.ctrlKey || e.metaKey) {
                                return;
                              }
                              // Разрешаем только цифры
                              if (!/[0-9]/.test(e.key)) {
                                e.preventDefault();
                              }
                            }}
                            onBlur={(e) => {
                              const formatted = formatPhoneInput(e.currentTarget.value);
                              e.currentTarget.value = formatted;
                            }}
                            className="input w-full"
                            placeholder="+7 (999) 123-45-67"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Марка авто
                          </label>
                          <input
                            name="carManufacturer"
                            type="text"
                            className="input w-full"
                            placeholder="Toyota"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Модель авто
                          </label>
                          <input
                            name="carModel"
                            type="text"
                            className="input w-full"
                            placeholder="Camry"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Цвет авто
                          </label>
                          <input
                            name="carColor"
                            type="text"
                            className="input w-full"
                            placeholder="Черный"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Гос. номер
                          </label>
                          <input
                            name="vehicleRegistrationPlate"
                            type="text"
                            className="input w-full"
                            placeholder="А123БВ777"
                          />
                        </div>
                      </div>
                      
                      <div>
                        <label htmlFor="source" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Откуда пришёл клиент
                        </label>
                        <select
                          id="source"
                          name="source"
                          className="input w-full"
                        >
                          <option value="">Не указано</option>
                          <option value={ClientSource.Instagram}>Instagram</option>
                          <option value={ClientSource.Telegram}>Telegram</option>
                          <option value={ClientSource.VK}>VK</option>
                          <option value={ClientSource.TwoGIS}>2GIS</option>
                          <option value={ClientSource.YandexMaps}>Яндекс Карты</option>
                          <option value={ClientSource.Avito}>Авито</option>
                          <option value={ClientSource.Friend}>От друга</option>
                          <option value={ClientSource.Other}>Другое</option>
                        </select>
                      </div>
                      
                      <div className="flex space-x-2">
                        <button
                          type="submit"
                          disabled={createClientMutation.isPending}
                          className="btn btn-primary flex-1"
                        >
                          {createClientMutation.isPending ? 'Создание...' : 'Создать клиента'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewClient(false);
                          }}
                          className="btn btn-secondary"
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {!isNewClient && (
                  <>
                    {/* Services Section */}
                    <div className="border-b pb-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Услуги</h3>
                        <button
                          type="button"
                          onClick={addService}
                          className="px-3 py-1.5 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center text-sm"
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Добавить услугу
                        </button>
                      </div>

                      {orderServices.length === 0 ? (
                        <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                          Добавьте услуги для заказа
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {orderServices.map((item, index) => (
                            <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                              <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div className="md:col-span-2">
                                  <select
                                    value={item.serviceId}
                                    onChange={(e) => updateService(index, 'serviceId', parseInt(e.target.value))}
                                    className="input w-full"
                                    required
                                  >
                                    <option value={0}>Выберите услугу</option>
                                    {services.map((service) => (
                                      <option key={service.id} value={service.id}>
                                        {service.name} (₽{service.basePrice})
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                
                                <div className="flex items-center gap-2">
                                  <label className="flex items-center cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={item.useBasePrice}
                                      onChange={(e) => updateService(index, 'useBasePrice', e.target.checked)}
                                      className="mr-2"
                                    />
                                    <span className="text-sm">Базовая цена</span>
                                  </label>
                                  
                                  {!item.useBasePrice && (
                                    <input
                                      type="number"
                                      value={item.customPrice}
                                      onChange={(e) => updateService(index, 'customPrice', e.target.value)}
                                      placeholder="Цена"
                                      className="input w-24"
                                      required
                                      min="0"
                                      step="0.01"
                                    />
                                  )}
                                </div>
                              </div>
                              
                              <button
                                type="button"
                                onClick={() => removeService(index)}
                                className="text-red-600 hover:text-red-800 p-2"
                              >
                                <X className="h-5 w-5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Workers Section */}
                    <div className="border-b pb-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Работники (необязательно)</h3>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {users.map((user) => (
                          <label
                            key={user.id}
                            className={`flex flex-col p-3 border rounded-lg cursor-pointer transition-colors ${
                              selectedWorkers.includes(user.id)
                                ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-500 dark:border-primary-600'
                                : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600'
                            }`}
                          >
                            <div className="flex items-center">
                              <input
                                type="checkbox"
                                checked={selectedWorkers.includes(user.id)}
                                onChange={() => toggleWorker(user.id)}
                                className="mr-2"
                              />
                              <div className="flex items-center flex-1">
                                <User className="h-4 w-4 mr-2 text-gray-400 dark:text-gray-500" />
                                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                  {user.username}{user.name ? ` (${user.name})` : ''}
                                </span>
                              </div>
                              {selectedWorkers.includes(user.id) && (
                                <Check className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                              )}
                            </div>
                            {user.commissionPercent !== undefined && user.commissionPercent !== null && user.commissionPercent > 0 && (
                              <div className="mt-1 ml-6 text-xs text-gray-500 dark:text-gray-400">
                                Процент: {user.commissionPercent}%
                              </div>
                            )}
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Overhead Amount Section */}
                    <div className="border-t pt-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Дополнительные расходы</h3>
                      <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                        <label htmlFor="overheadAmount" className="block text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">
                          Амортизация (₽)
                        </label>
                        <input
                          id="overheadAmount"
                          name="overheadAmount"
                          type="number"
                          step="0.01"
                          min="0"
                          className="input w-full mb-2"
                          placeholder="0.00"
                        />
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          Дополнительная финансовая нагрузка (износ оборудования, электроэнергия, аренда и т.д.). Будет добавлена к сумме заказа.
                        </p>
                      </div>
                    </div>

                    {/* Submit Buttons */}
                    <div className="flex justify-end space-x-3 pt-4">
                      <button
                        type="button"
                        onClick={resetModal}
                        className="btn btn-secondary"
                      >
                        Отмена
                      </button>
                      <button
                        type="submit"
                        disabled={createMutation.isPending || !selectedClientId || orderServices.length === 0}
                        className="btn btn-primary"
                      >
                        {createMutation.isPending ? 'Создание...' : 'Создать заказ'}
                      </button>
                    </div>
                  </>
                )}
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Inventory Modal */}
      {isInventoryModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Добавить расходники</h2>
                <button
                  onClick={() => {
                    setIsInventoryModalOpen(false);
                    setSelectedOrderId(null);
                    setInventoryUsages([]);
                    setSelectedPaymentType('Cash');
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="mb-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Укажите какие расходники были использованы для выполнения заказа #{selectedOrderId}.
                  Если расходники не использовались, просто нажмите "Завершить заказ".
                </p>
              </div>

              {/* Payment Type Selection */}
              <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <label className="block text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Тип оплаты *
                </label>
                <select
                  value={selectedPaymentType}
                  onChange={(e) => setSelectedPaymentType(e.target.value)}
                  className="input w-full mb-2"
                  required
                >
                  <option value="BankTerminal">Банковский терминал</option>
                  <option value="Cash">Наличные</option>
                  <option value="Card">Карта</option>
                </select>
                {balances.length > 0 && (() => {
                  const selectedBalance = balances.find((b: any) => b.paymentType === selectedPaymentType);
                  return selectedBalance ? (
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      <span className="font-medium">Комиссия эквайринга:</span>{' '}
                      <span className="font-bold text-orange-600 dark:text-orange-400">
                        {selectedBalance.acquiringFeePercent}%
                      </span>
                      <p className="text-xs mt-1">
                        Будет учтена при расчете прибыли
                      </p>
                    </div>
                  ) : null;
                })()}
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Расходники</h3>
                  <button
                    type="button"
                    onClick={addInventoryUsage}
                    className="btn btn-secondary btn-sm"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Добавить расходник
                  </button>
                </div>

                {inventoryUsages.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                    Расходники не добавлены. Прибыль будет равна сумме заказа.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {inventoryUsages.map((item, index) => (
                      <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="flex-1 grid grid-cols-2 gap-3">
                          <select
                            value={item.inventoryItemId}
                            onChange={(e) => updateInventoryUsage(index, 'inventoryItemId', parseInt(e.target.value))}
                            className="input w-full"
                            required
                          >
                            <option value={0}>Выберите расходник</option>
                            {inventory.map((inv: any) => (
                              <option key={inv.id} value={inv.id}>
                                {inv.name} ({inv.quantity} {inv.unit})
                              </option>
                            ))}
                          </select>
                          
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => updateInventoryUsage(index, 'quantity', e.target.value)}
                            placeholder="Количество"
                            className="input w-full"
                            required
                            min="0"
                            step="0.01"
                          />
                        </div>
                        
                        <button
                          type="button"
                          onClick={() => removeInventoryUsage(index)}
                          className="text-red-600 hover:text-red-800 dark:hover:text-red-400 p-2"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-6 mt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setIsInventoryModalOpen(false);
                    setSelectedOrderId(null);
                    setInventoryUsages([]);
                  }}
                  className="btn btn-secondary"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleInventorySubmit}
                  className="btn btn-primary"
                >
                  Завершить заказ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {isRatingModalOpen && orderToRate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  Оценка работников - Заказ #{orderToRate.id}
                </h2>
                <button
                  onClick={() => {
                    setIsRatingModalOpen(false);
                    setOrderToRate(null);
                    setWorkerRatings([]);
                    setSelectedOrderId(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="space-y-6">
                {orderToRate.workers.map((worker, index) => {
                  const rating = workerRatings.find(r => r.workerId === worker.userId);
                  if (!rating) return null;

                  return (
                    <div key={worker.userId} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center">
                          <User className="h-5 w-5 mr-2 text-gray-400" />
                          <span className="font-medium text-gray-900 dark:text-gray-100">
                            {worker.username}
                          </span>
                        </div>
                      </div>

                      {/* Star Rating */}
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Оценка *
                        </label>
                        <div className="flex space-x-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => {
                                const updated = [...workerRatings];
                                updated[index] = { ...updated[index], rating: star };
                                setWorkerRatings(updated);
                              }}
                              className={`text-3xl transition-colors ${
                                star <= rating.rating
                                  ? 'text-yellow-400 hover:text-yellow-500'
                                  : 'text-gray-300 dark:text-gray-600 hover:text-yellow-300'
                              }`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Comment */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Комментарий (опционально)
                        </label>
                        <textarea
                          value={rating.comment}
                          onChange={(e) => {
                            const updated = [...workerRatings];
                            updated[index] = { ...updated[index], comment: e.target.value };
                            setWorkerRatings(updated);
                          }}
                          placeholder="Напишите комментарий..."
                          className="input w-full"
                          rows={3}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setIsRatingModalOpen(false);
                    setOrderToRate(null);
                    setWorkerRatings([]);
                    setSelectedOrderId(null);
                  }}
                  className="btn btn-secondary"
                >
                  Пропустить
                </button>
                <button
                  type="button"
                  onClick={handleRatingSubmit}
                  className="btn btn-primary"
                >
                  Сохранить оценки
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Order Modal */}
      {isEditModalOpen && orderToEdit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  Редактировать заказ #{orderToEdit.id}
                </h2>
                <button
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setOrderToEdit(null);
                    setEditInventoryUsages([]);
                    setEditServices([]);
                    setEditPaymentType('Cash');
                    setEditSelectedWorkers([]);
                    setEditWorkerCommissions({});
                    setEditWorkerPaymentTypes({});
                    setEditWorkerFixedAmounts({});
                    setEditManualConsumablesCost('');
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Order Info */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Информация о заказе</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Клиент:</span>
                      <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{orderToEdit.clientName}</span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Телефон:</span>
                      <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{orderToEdit.clientPhone || '—'}</span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Автомобиль:</span>
                      <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">
                        {orderToEdit.carManufacturer && orderToEdit.carModel 
                          ? `${orderToEdit.carManufacturer} ${orderToEdit.carModel}` 
                          : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Гос. номер:</span>
                      <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">{orderToEdit.vehicleRegistrationPlate || '—'}</span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Дата создания:</span>
                      <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">
                        {format(new Date(orderToEdit.orderDate), 'dd.MM.yyyy', { locale: ru })}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Дата выполнения:</span>
                      <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">
                        {orderToEdit.completedAt ? format(new Date(orderToEdit.completedAt), 'dd.MM.yyyy HH:mm', { locale: ru }) : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Сумма заказа:</span>
                      <span className="ml-2 font-bold text-gray-900 dark:text-gray-100">₽{orderToEdit.totalAmount.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Статус:</span>
                      <span className="ml-2">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[orderToEdit.status]}`}>
                          {statusLabels[orderToEdit.status]}
                        </span>
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Амортизация:</span>
                      <span className="ml-2 font-medium text-gray-900 dark:text-gray-100">₽{(orderToEdit.overheadAmount || 0).toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Расходники:</span>
                      <span className="ml-2 font-medium text-red-600 dark:text-red-400">₽{orderToEdit.totalCost.toLocaleString()}</span>
                      {orderToEdit.manualConsumablesCost && orderToEdit.manualConsumablesCost > 0 && (
                        <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">
                          (вкл. ₽{orderToEdit.manualConsumablesCost.toLocaleString()} ручная корректировка)
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Зарплата:</span>
                      <span className="ml-2 font-medium text-orange-600 dark:text-orange-400">₽{orderToEdit.workerSalary.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Прибыль:</span>
                      <span className="ml-2 font-bold text-green-600 dark:text-green-400">₽{orderToEdit.profit.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Current Services */}
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Текущие услуги</h3>
                  {orderToEdit.services && orderToEdit.services.length > 0 ? (
                    <div className="space-y-2">
                      {orderToEdit.services.map((service) => (
                        <div key={service.id} className="flex items-center justify-between p-2 bg-white dark:bg-gray-700 rounded">
                          <span className="text-sm text-gray-900 dark:text-gray-100">
                            {service.serviceName} - ₽{service.customPrice.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm(`Вы уверены, что хотите удалить услугу "${service.serviceName}"?`)) {
                                try {
                                  await apiService.removeServiceFromOrder(orderToEdit.id, service.id);
                                  queryClient.invalidateQueries({ queryKey: ['orders'] });
                                  // Обновляем данные заказа в модальном окне
                                  const updatedOrder = await apiService.getOrder(orderToEdit.id);
                                  setOrderToEdit(updatedOrder);
                                  alert('Услуга успешно удалена!');
                                } catch (error) {
                                  console.error('Ошибка при удалении услуги:', error);
                                  alert('Ошибка при удалении услуги. Проверьте консоль для деталей.');
                                }
                              }
                            }}
                            className="text-red-600 hover:text-red-800 dark:hover:text-red-400 p-1"
                            title="Удалить услугу"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400">Нет услуг</p>
                  )}
                </div>

                {/* Add More Services */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Добавить услуги</h3>
                    <button
                      type="button"
                      onClick={addEditService}
                      className="btn btn-secondary btn-sm"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Добавить
                    </button>
                  </div>

                  {editServices.length === 0 ? (
                    <div className="text-center py-6 text-gray-500 dark:text-gray-400 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                      Нет дополнительных услуг
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {editServices.map((item, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                          <div className="flex-1 space-y-3">
                            <select
                              value={item.serviceId}
                              onChange={(e) => updateEditService(index, 'serviceId', parseInt(e.target.value))}
                              className="input w-full"
                            >
                              <option value={0}>Выберите услугу</option>
                              {services.map((service) => (
                                <option key={service.id} value={service.id}>
                                  {service.name} (базовая цена: ₽{service.basePrice.toLocaleString()})
                                </option>
                              ))}
                            </select>
                            
                            <div className="flex items-center gap-3">
                              <label className="flex items-center">
                                <input
                                  type="checkbox"
                                  checked={item.useBasePrice}
                                  onChange={(e) => updateEditService(index, 'useBasePrice', e.target.checked)}
                                  className="mr-2"
                                />
                                <span className="text-sm text-gray-700 dark:text-gray-300">Использовать базовую цену</span>
                              </label>
                              
                              {!item.useBasePrice && (
                                <input
                                  type="number"
                                  value={item.customPrice}
                                  onChange={(e) => updateEditService(index, 'customPrice', e.target.value)}
                                  placeholder="Своя цена"
                                  className="input flex-1"
                                  min="0"
                                  step="0.01"
                                />
                              )}
                            </div>
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => removeEditService(index)}
                            className="text-red-600 hover:text-red-800 dark:hover:text-red-400 p-2"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Payment Type */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    Тип оплаты
                  </label>
                  <select
                    value={editPaymentType}
                    onChange={(e) => setEditPaymentType(e.target.value)}
                    className="input w-full"
                  >
                    <option value="BankTerminal">Банковский терминал</option>
                    <option value="Cash">Наличные</option>
                    <option value="Card">Карта</option>
                  </select>
                  {balances.length > 0 && (() => {
                    const selectedBalance = balances.find((b: any) => b.paymentType === editPaymentType);
                    return selectedBalance ? (
                      <div className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                        <span className="font-medium">Комиссия эквайринга:</span>{' '}
                        <span className="font-bold text-orange-600 dark:text-orange-400">
                          {selectedBalance.acquiringFeePercent}%
                        </span>
                      </div>
                    ) : null;
                  })()}
                </div>

                {/* Workers Selection */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Работники</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {users.map((user) => (
                      <label
                        key={user.id}
                        className={`flex flex-col p-3 border rounded-lg cursor-pointer transition-colors ${
                          editSelectedWorkers.includes(user.id)
                            ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-500 dark:border-primary-600'
                            : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600'
                        }`}
                      >
                        <div className="flex items-center">
                          <input
                            type="checkbox"
                            checked={editSelectedWorkers.includes(user.id)}
                            onChange={() => {
                              const isSelected = editSelectedWorkers.includes(user.id);
                              setEditSelectedWorkers(prev =>
                                isSelected
                                  ? prev.filter(id => id !== user.id)
                                  : [...prev, user.id]
                              );
                              // Initialize commission percentage when selecting worker
                              if (!isSelected && !editWorkerCommissions[user.id]) {
                                setEditWorkerCommissions(prev => ({
                                  ...prev,
                                  [user.id]: user.commissionPercent || 0
                                }));
                              }
                            }}
                            className="mr-2"
                          />
                          <div className="flex items-center flex-1">
                            <User className="h-4 w-4 mr-2 text-gray-400 dark:text-gray-500" />
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {user.username}{user.name ? ` (${user.name})` : ''}
                            </span>
                          </div>
                          {editSelectedWorkers.includes(user.id) && (
                            <Check className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                          )}
                        </div>
                        {editSelectedWorkers.includes(user.id) && (
                          <div className="mt-2 ml-6 space-y-2">
                            <div>
                              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Тип оплаты:
                              </label>
                              <select
                                value={editWorkerPaymentTypes[user.id] || 'Percent'}
                                onChange={(e) => {
                                  setEditWorkerPaymentTypes(prev => ({
                                    ...prev,
                                    [user.id]: e.target.value
                                  }));
                                }}
                                className="input w-full text-sm"
                              >
                                <option value="Percent">Процент от прибыли</option>
                                <option value="Fixed">Фиксированная сумма</option>
                              </select>
                            </div>
                            {(editWorkerPaymentTypes[user.id] || 'Percent') === 'Percent' ? (
                              <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                  Процент комиссии:
                                </label>
                                <div className="flex items-center">
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.1"
                                    value={editWorkerCommissions[user.id] || 0}
                                    onChange={(e) => {
                                      setEditWorkerCommissions(prev => ({
                                        ...prev,
                                        [user.id]: parseFloat(e.target.value) || 0
                                      }));
                                    }}
                                    className="input w-24 text-sm"
                                    placeholder="0"
                                  />
                                  <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">%</span>
                                </div>
                              </div>
                            ) : (
                              <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                  Фиксированная сумма:
                                </label>
                                <div className="flex items-center">
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={editWorkerFixedAmounts[user.id] || 0}
                                    onChange={(e) => {
                                      setEditWorkerFixedAmounts(prev => ({
                                        ...prev,
                                        [user.id]: parseFloat(e.target.value) || 0
                                      }));
                                    }}
                                    className="input w-32 text-sm"
                                    placeholder="0"
                                  />
                                  <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">₽</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Current Inventory Usages (Read-only) */}
                {orderToEdit.inventoryUsages && orderToEdit.inventoryUsages.length > 0 && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Текущие расходники</h3>
                    <div className="space-y-2">
                      {orderToEdit.inventoryUsages.map((usage) => (
                        <div key={usage.id} className="flex justify-between items-center text-sm">
                          <span className="text-gray-900 dark:text-gray-100">
                            {usage.inventoryItemName}
                          </span>
                          <span className="text-gray-600 dark:text-gray-400">
                            {usage.quantityUsed} {unitLabels[usage.unit] || usage.unit} × ₽{usage.costPrice.toLocaleString()} = ₽{(usage.quantityUsed * usage.costPrice).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Add More Inventory */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Добавить расходники</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setEditInventoryUsages([...editInventoryUsages, { inventoryItemId: 0, quantity: '' }]);
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Добавить
                    </button>
                  </div>

                  {editInventoryUsages.length === 0 ? (
                    <div className="text-center py-6 text-gray-500 dark:text-gray-400 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                      Нет дополнительных расходников
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {editInventoryUsages.map((item, index) => (
                        <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                          <div className="flex-1 grid grid-cols-2 gap-3">
                            <select
                              value={item.inventoryItemId}
                              onChange={(e) => {
                                const updated = [...editInventoryUsages];
                                updated[index] = { ...updated[index], inventoryItemId: parseInt(e.target.value) };
                                setEditInventoryUsages(updated);
                              }}
                              className="input w-full"
                            >
                              <option value={0}>Выберите расходник</option>
                              {inventory.map((inv: any) => (
                                <option key={inv.id} value={inv.id}>
                                  {inv.name} ({inv.quantity} {inv.unit})
                                </option>
                              ))}
                            </select>
                            
                            <input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => {
                                const updated = [...editInventoryUsages];
                                updated[index] = { ...updated[index], quantity: e.target.value };
                                setEditInventoryUsages(updated);
                              }}
                              placeholder="Количество"
                              className="input w-full"
                              min="0"
                              step="0.01"
                            />
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => {
                              setEditInventoryUsages(editInventoryUsages.filter((_, i) => i !== index));
                            }}
                            className="text-red-600 hover:text-red-800 dark:hover:text-red-400 p-2"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Manual Consumables Cost */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    Дополнительная стоимость расходников (₽)
                  </label>
                  <input
                    type="number"
                    value={editManualConsumablesCost}
                    onChange={(e) => setEditManualConsumablesCost(e.target.value)}
                    placeholder="0"
                    className="input w-full"
                    min="0"
                    step="0.01"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Эта сумма будет добавлена к стоимости расходников из списка выше
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditModalOpen(false);
                      setOrderToEdit(null);
                      setEditInventoryUsages([]);
                      setEditServices([]);
                      setEditPaymentType('Cash');
                      setEditSelectedWorkers([]);
                      setEditWorkerCommissions({});
                      setEditWorkerPaymentTypes({});
                      setEditWorkerFixedAmounts({});
                      setEditManualConsumablesCost('');
                    }}
                    className="btn btn-secondary"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!orderToEdit) return;

                      try {
                        // Add new services if any
                        if (editServices.length > 0) {
                          const servicesData = editServices
                            .filter(s => s.serviceId > 0)
                            .map(s => ({
                              serviceId: s.serviceId,
                              customPrice: s.useBasePrice ? undefined : parseFloat(s.customPrice) || undefined
                            }));
                          
                          if (servicesData.length > 0) {
                            await apiService.addServicesToOrder(orderToEdit.id, servicesData);
                          }
                        }

                        // Update workers with commission percentages or fixed amounts
                        const workersData = editSelectedWorkers.map(userId => ({
                          userId,
                          commissionPercent: editWorkerCommissions[userId] || 0,
                          paymentType: editWorkerPaymentTypes[userId] || 'Percent',
                          fixedAmount: editWorkerFixedAmounts[userId] || undefined
                        }));
                        await apiService.updateOrderWorkers(orderToEdit.id, workersData);

                        // Update payment type and inventory without changing status
                        await apiService.addInventoryToOrder(orderToEdit.id, {
                          inventoryUsages: editInventoryUsages
                            .filter(item => item.inventoryItemId > 0 && item.quantity)
                            .map(item => ({
                              inventoryItemId: item.inventoryItemId,
                              quantity: parseFloat(item.quantity)
                            })),
                          paymentType: editPaymentType,
                          changeStatusToDone: false,
                          manualConsumablesCost: editManualConsumablesCost ? parseFloat(editManualConsumablesCost) : undefined
                        });

                        // Refresh orders
                        queryClient.invalidateQueries({ queryKey: ['orders'] });
                        queryClient.invalidateQueries({ queryKey: ['inventory'] });
                        
                        // Close modal
                        setIsEditModalOpen(false);
                        setOrderToEdit(null);
                        setEditInventoryUsages([]);
                        setEditServices([]);
                        setEditPaymentType('Cash');
                        setEditSelectedWorkers([]);
                        setEditWorkerCommissions({});
                        setEditWorkerPaymentTypes({});
                        setEditWorkerFixedAmounts({});
                        setEditManualConsumablesCost('');
                        
                        alert('Заказ успешно обновлен!');
                      } catch (error) {
                        console.error('Ошибка при обновлении заказа:', error);
                        alert('Ошибка при обновлении заказа. Проверьте консоль для деталей.');
                      }
                    }}
                    className="btn btn-primary"
                  >
                    Сохранить изменения
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
