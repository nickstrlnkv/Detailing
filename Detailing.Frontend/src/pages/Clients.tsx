import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Edit2, Trash2, Phone, Car, X } from 'lucide-react';
import { apiService } from '../services/api';
import type { Client, CreateClientRequest, CreateClientVehicleRequest } from '../types/api';
import { ClientSource } from '../types/api';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { formatPhoneDisplay, formatPhoneInput, normalizePhone } from '../utils/phoneFormat';

const getSourceLabel = (source: string): string => {
  const labels: Record<string, string> = {
    'Instagram': 'Instagram',
    'Telegram': 'Telegram',
    'VK': 'VK',
    'TwoGIS': '2GIS',
    'YandexMaps': 'Яндекс Карты',
    'Avito': 'Авито',
    'Friend': 'От друга',
    'Other': 'Другое',
  };
  return labels[source] || source || 'Неизвестно';
};

export default function Clients() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [additionalVehicles, setAdditionalVehicles] = useState<CreateClientVehicleRequest[]>([]);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const itemsPerPage = 10;
  const queryClient = useQueryClient();

  const { data: clients = [], isLoading } = useQuery<Client[]>({
    queryKey: ['clients'],
    queryFn: () => apiService.getClients(),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateClientRequest) => apiService.createClient(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      handleCloseModal();
    },
    onError: (error) => {
      console.error('Ошибка при создании клиента:', error);
      alert('Ошибка при создании клиента. Проверьте консоль для деталей.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CreateClientRequest> }) =>
      apiService.updateClient(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      handleCloseModal();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiService.deleteClient(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });

  const filteredClients = clients.filter((client) =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.phoneNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.vehicleRegistrationPlate?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination
  const totalPages = Math.ceil(filteredClients.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedClients = filteredClients.slice(startIndex, endIndex);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const rawPhone = formData.get('phoneNumber') as string;
    const sourceValue = formData.get('source') as string;
    const data: CreateClientRequest = {
      name: formData.get('name') as string,
      phoneNumber: rawPhone ? normalizePhone(rawPhone) : undefined,
      carManufacturer: formData.get('carManufacturer') as string || undefined,
      carModel: formData.get('carModel') as string || undefined,
      carColor: formData.get('carColor') as string || undefined,
      vehicleRegistrationPlate: formData.get('vehicleRegistrationPlate') as string || undefined,
      source: sourceValue ? parseInt(sourceValue) as ClientSource : undefined,
      additionalVehicles: additionalVehicles.length > 0 ? additionalVehicles : undefined,
    };

    if (editingClient) {
      updateMutation.mutate({ id: editingClient.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingClient(null);
    setAdditionalVehicles([]);
  };

  const addAdditionalVehicle = () => {
    setAdditionalVehicles([...additionalVehicles, {
      carManufacturer: '',
      carModel: '',
      carColor: '',
      vehicleRegistrationPlate: '',
      isPrimary: false,
    }]);
  };

  const removeAdditionalVehicle = (index: number) => {
    setAdditionalVehicles(additionalVehicles.filter((_, i) => i !== index));
  };

  const updateAdditionalVehicle = (index: number, field: keyof CreateClientVehicleRequest, value: string | boolean) => {
    const updated = [...additionalVehicles];
    updated[index] = { ...updated[index], [field]: value };
    setAdditionalVehicles(updated);
  };

  useEffect(() => {
    if (isModalOpen && phoneInputRef.current) {
      phoneInputRef.current.value = editingClient?.phoneNumber ? formatPhoneInput(editingClient.phoneNumber) : '';
    }
  }, [isModalOpen, editingClient]);

  const handleDelete = (id: number) => {
    if (window.confirm('Вы уверены, что хотите удалить этого клиента?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Клиенты</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Управление базой клиентов</p>
        </div>
        <button
          onClick={() => {
            setEditingClient(null);
            setIsModalOpen(true);
          }}
          className="btn btn-primary mt-4 sm:mt-0"
        >
          <Plus className="h-5 w-5 mr-2" />
          Добавить клиента
        </button>
      </div>

      {/* Search */}
      <div className="card">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Поиск по имени, телефону или номеру авто..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="input pl-10 w-full"
          />
        </div>
      </div>

      {/* Clients list */}
      <div className="card">
        {isLoading ? (
          <div className="text-center py-8">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
          </div>
        ) : filteredClients.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">Клиенты не найдены</p>
          </div>
        ) : (
          <>
          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {paginatedClients.map((client) => (
              <div key={client.id} className="p-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900/30 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button
                      onClick={() => navigate(`/clients/${client.id}`)}
                      className="text-base font-semibold text-primary-600 dark:text-primary-400 hover:underline text-left"
                    >
                      {client.name}
                    </button>
                    {client.phoneNumber && (
                      <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        <Phone className="h-3.5 w-3.5 mr-1" />
                        {formatPhoneDisplay(client.phoneNumber)}
                      </div>
                    )}
                  </div>
                  {client.source !== undefined && client.source !== null && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                      {getSourceLabel(String(client.source))}
                    </span>
                  )}
                </div>
                {(client.carManufacturer || client.carModel || client.vehicleRegistrationPlate) && (
                  <div className="text-xs text-gray-700 dark:text-gray-300 flex items-center gap-1">
                    <Car className="h-3.5 w-3.5 text-gray-400" />
                    <span>
                      {[client.carManufacturer, client.carModel, client.vehicleRegistrationPlate, client.carColor]
                        .filter(Boolean)
                        .join(' • ')}
                    </span>
                  </div>
                )}
                <div className="flex justify-end gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                  <button
                    onClick={() => handleEdit(client)}
                    className="px-3 py-1.5 text-xs bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-primary-600 flex items-center gap-1"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Изменить
                  </button>
                  <button
                    onClick={() => handleDelete(client.id)}
                    className="px-3 py-1.5 text-xs bg-red-50 dark:bg-red-900/20 rounded-lg text-red-600 flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Удалить
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Клиент
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Контакты
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Автомобиль
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Источник
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Дата добавления
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Действия
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {paginatedClients.map((client) => (
                  <tr key={client.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => navigate(`/clients/${client.id}`)}
                        className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 hover:underline transition-colors"
                      >
                        {client.name}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {client.phoneNumber && (
                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          <Phone className="h-4 w-4 mr-1" />
                          {formatPhoneDisplay(client.phoneNumber)}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {(client.carManufacturer || client.carModel || client.vehicleRegistrationPlate) ? (
                        <div className="text-sm">
                          <div className="flex items-center text-gray-900 dark:text-gray-100">
                            <Car className="h-4 w-4 mr-1" />
                            {client.carManufacturer} {client.carModel}
                          </div>
                          <div className="text-gray-500 dark:text-gray-400 text-xs mt-1">
                            {client.vehicleRegistrationPlate || 'Нет номера'}
                            {client.carColor && ` • ${client.carColor}`}
                          </div>
                        </div>
                      ) : (
                        <span className="text-gray-400 dark:text-gray-500 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {client.source !== undefined && client.source !== null ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                          {getSourceLabel(String(client.source))}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {client.createdAt ? format(new Date(client.createdAt), 'dd.MM.yyyy', { locale: ru }) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEdit(client)}
                        className="text-primary-600 hover:text-primary-900 mr-4"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(client.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}

        {/* Pagination */}
        {filteredClients.length > itemsPerPage && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-700">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              Показано {startIndex + 1}-{Math.min(endIndex, filteredClients.length)} из {filteredClients.length}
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

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  {editingClient ? 'Редактировать клиента' : 'Добавить клиента'}
                </h2>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Имя клиента *
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    defaultValue={editingClient?.name}
                    className="input w-full"
                    placeholder="Иван Иванов"
                  />
                </div>

                <div>
                  <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Телефон
                  </label>
                  <input
                    ref={phoneInputRef}
                    id="phoneNumber"
                    name="phoneNumber"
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

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="carManufacturer" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Марка авто
                    </label>
                    <input
                      id="carManufacturer"
                      name="carManufacturer"
                      type="text"
                      defaultValue={editingClient?.carManufacturer}
                      className="input w-full"
                      placeholder="Toyota"
                    />
                  </div>

                  <div>
                    <label htmlFor="carModel" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Модель авто
                    </label>
                    <input
                      id="carModel"
                      name="carModel"
                      type="text"
                      defaultValue={editingClient?.carModel}
                      className="input w-full"
                      placeholder="Camry"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="carColor" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Цвет авто
                    </label>
                    <input
                      id="carColor"
                      name="carColor"
                      type="text"
                      defaultValue={editingClient?.carColor}
                      className="input w-full"
                      placeholder="Черный"
                    />
                  </div>

                  <div>
                    <label htmlFor="vehicleRegistrationPlate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Гос. номер
                    </label>
                    <input
                      id="vehicleRegistrationPlate"
                      name="vehicleRegistrationPlate"
                      type="text"
                      defaultValue={editingClient?.vehicleRegistrationPlate}
                      className="input w-full"
                      placeholder="А1В23БВ777"
                    />
                  </div>
                </div>

                {/* Additional Vehicles Section */}
                {!editingClient && (
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Дополнительные автомобили
                      </h3>
                      <button
                        type="button"
                        onClick={addAdditionalVehicle}
                        className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Добавить автомобиль
                      </button>
                    </div>

                    {additionalVehicles.map((vehicle, index) => (
                      <div key={index} className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg mb-3 relative">
                        <button
                          type="button"
                          onClick={() => removeAdditionalVehicle(index)}
                          className="absolute top-2 right-2 text-gray-400 hover:text-red-600"
                        >
                          <X className="h-4 w-4" />
                        </button>

                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                              Марка
                            </label>
                            <input
                              type="text"
                              value={vehicle.carManufacturer || ''}
                              onChange={(e) => updateAdditionalVehicle(index, 'carManufacturer', e.target.value)}
                              className="input w-full text-sm"
                              placeholder="Toyota"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                              Модель
                            </label>
                            <input
                              type="text"
                              value={vehicle.carModel || ''}
                              onChange={(e) => updateAdditionalVehicle(index, 'carModel', e.target.value)}
                              className="input w-full text-sm"
                              placeholder="Camry"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                              Цвет
                            </label>
                            <input
                              type="text"
                              value={vehicle.carColor || ''}
                              onChange={(e) => updateAdditionalVehicle(index, 'carColor', e.target.value)}
                              className="input w-full text-sm"
                              placeholder="Черный"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                              Гос. номер
                            </label>
                            <input
                              type="text"
                              value={vehicle.vehicleRegistrationPlate || ''}
                              onChange={(e) => updateAdditionalVehicle(index, 'vehicleRegistrationPlate', e.target.value)}
                              className="input w-full text-sm"
                              placeholder="А1В23БВ777"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label htmlFor="source" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Откуда пришёл клиент
                  </label>
                  <select
                    id="source"
                    name="source"
                    defaultValue={editingClient?.source || ''}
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

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="btn btn-secondary"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="btn btn-primary"
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? 'Сохранение...'
                      : editingClient
                      ? 'Сохранить'
                      : 'Добавить'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
