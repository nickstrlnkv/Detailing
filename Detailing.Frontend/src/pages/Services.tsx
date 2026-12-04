import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit2, Trash2, Wrench, X } from 'lucide-react';
import { apiService } from '../services/api';
import type { Service, CreateServiceRequest, Partner, SystemSettings } from '../types/api';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

export default function Services() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [name, setName] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [defaultWorkerPercent, setDefaultWorkerPercent] = useState('');
  const [defaultConsumablesPercent, setDefaultConsumablesPercent] = useState('');
  const [partnerSplitMode, setPartnerSplitMode] = useState<'Equal30' | 'Custom'>('Equal30');
  const [p1Percent, setP1Percent] = useState('30');
  const [p2Percent, setP2Percent] = useState('30');
  const [p3Percent, setP3Percent] = useState('30');
  const [reservePercent, setReservePercent] = useState('10');

  const queryClient = useQueryClient();

  const { data: services = [], isLoading } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: () => apiService.getServices(),
  });

  const { data: partners = [] } = useQuery<Partner[]>({
    queryKey: ['partners'],
    queryFn: () => apiService.getPartners(),
  });

  const { data: settings } = useQuery<SystemSettings>({
    queryKey: ['systemSettings'],
    queryFn: () => apiService.getSystemSettings(),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateServiceRequest) => apiService.createService(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      closeModal();
    },
    onError: (error: any) => {
      alert(error?.response?.data?.message || 'Ошибка при создании услуги');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CreateServiceRequest> }) =>
      apiService.updateService(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      closeModal();
    },
    onError: (error: any) => {
      alert(error?.response?.data?.message || 'Ошибка при обновлении услуги');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiService.deleteService(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingService(null);
  };

  const openCreateModal = () => {
    setEditingService(null);
    setName('');
    setBasePrice('');
    setDefaultWorkerPercent('');
    setDefaultConsumablesPercent('');
    setPartnerSplitMode('Equal30');
    setP1Percent(String(partners[0]?.defaultSharePercent ?? 30));
    setP2Percent(String(partners[1]?.defaultSharePercent ?? 30));
    setP3Percent(String(partners[2]?.defaultSharePercent ?? 30));
    setReservePercent(String(settings?.defaultReservePercent ?? 10));
    setIsModalOpen(true);
  };

  const handleEdit = (service: Service) => {
    setEditingService(service);
    setName(service.name);
    setBasePrice(String(service.basePrice));
    setDefaultWorkerPercent(service.defaultWorkerPercent != null ? String(service.defaultWorkerPercent) : '');
    setDefaultConsumablesPercent(service.defaultConsumablesPercent != null ? String(service.defaultConsumablesPercent) : '');
    const isCustom = service.partnerSplitMode === 'Custom';
    setPartnerSplitMode(isCustom ? 'Custom' : 'Equal30');
    setP1Percent(String(service.p1Percent ?? partners[0]?.defaultSharePercent ?? 30));
    setP2Percent(String(service.p2Percent ?? partners[1]?.defaultSharePercent ?? 30));
    setP3Percent(String(service.p3Percent ?? partners[2]?.defaultSharePercent ?? 30));
    setReservePercent(String(service.reservePercent ?? settings?.defaultReservePercent ?? 10));
    setIsModalOpen(true);
  };

  const apply40Preset = (leaderIdx: number) => {
    setPartnerSplitMode('Custom');
    setP1Percent(leaderIdx === 0 ? '40' : '25');
    setP2Percent(leaderIdx === 1 ? '40' : '25');
    setP3Percent(leaderIdx === 2 ? '40' : '25');
    setReservePercent(String(settings?.defaultReservePercent ?? 10));
  };

  const customSum =
    (parseFloat(p1Percent) || 0) +
    (parseFloat(p2Percent) || 0) +
    (parseFloat(p3Percent) || 0) +
    (parseFloat(reservePercent) || 0);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (partnerSplitMode === 'Custom' && Math.abs(customSum - 100) > 0.01) {
      alert(`Сумма долей партнёров и кубышки должна быть равна 100% (сейчас ${customSum}%)`);
      return;
    }

    const data: CreateServiceRequest = {
      name: name.trim(),
      basePrice: parseFloat(basePrice) || 0,
      defaultWorkerPercent: defaultWorkerPercent ? parseFloat(defaultWorkerPercent) : null,
      defaultConsumablesPercent: defaultConsumablesPercent ? parseFloat(defaultConsumablesPercent) : null,
      partnerSplitMode,
      p1Percent: partnerSplitMode === 'Custom' ? parseFloat(p1Percent) || 0 : null,
      p2Percent: partnerSplitMode === 'Custom' ? parseFloat(p2Percent) || 0 : null,
      p3Percent: partnerSplitMode === 'Custom' ? parseFloat(p3Percent) || 0 : null,
      reservePercent: partnerSplitMode === 'Custom' ? parseFloat(reservePercent) || 0 : null,
    };

    if (editingService) {
      updateMutation.mutate({ id: editingService.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id: number) => {
    if (window.confirm('Вы уверены, что хотите удалить эту услугу?')) {
      deleteMutation.mutate(id);
    }
  };

  const filteredServices = services.filter((service) =>
    service.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const p1Name = partners[0]?.displayName || 'Партнёр 1';
  const p2Name = partners[1]?.displayName || 'Партнёр 2';
  const p3Name = partners[2]?.displayName || 'Партнёр 3';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Услуги</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Управление каталогом услуг и ставками</p>
        </div>
        <button onClick={openCreateModal} className="btn btn-primary mt-4 sm:mt-0">
          <Plus className="h-5 w-5 mr-2" />
          Добавить услугу
        </button>
      </div>

      {/* Search */}
      <div className="card">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Поиск услуг..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10 w-full"
          />
        </div>
      </div>

      {/* Services grid */}
      {isLoading ? (
        <div className="text-center py-8">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="card text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">Услуги не найдены</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filteredServices.map((service) => (
            <div key={service.id} className="card hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-primary-100 dark:bg-primary-900 rounded-lg">
                    <Wrench className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{service.name}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {service.createdAt ? format(new Date(service.createdAt), 'dd.MM.yyyy', { locale: ru }) : '-'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <div className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                  ₽{service.basePrice.toLocaleString()}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Базовая цена</p>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                  ЗП мастера: {service.defaultWorkerPercent ?? settings?.defaultWorkerPercent ?? 35}%
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                  Материалы: {service.defaultConsumablesPercent ?? settings?.defaultConsumablesPercent ?? 20}%
                </span>
                {service.partnerSplitMode === 'Custom' ? (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                    Доли: {service.p1Percent}/{service.p2Percent}/{service.p3Percent} + {service.reservePercent}%
                  </span>
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                    Стандарт (30/30/30 + 10%)
                  </span>
                )}
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(service)}
                  className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center justify-center text-sm"
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Изменить
                </button>
                <button
                  onClick={() => handleDelete(service.id)}
                  className="px-4 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 sm:p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-lg w-full max-h-[95vh] overflow-y-auto">
            <div className="p-4 sm:p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  {editingService ? 'Редактировать услугу' : 'Добавить услугу'}
                </h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Название услуги *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input w-full"
                    placeholder="Например: Полировка кузова / Тонировка"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Базовая цена (₽) *
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    required
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    className="input w-full"
                    placeholder="0.00"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Стандарт ЗП мастера (%)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min="0"
                      max="100"
                      value={defaultWorkerPercent}
                      onChange={(e) => setDefaultWorkerPercent(e.target.value)}
                      className="input w-full"
                      placeholder={`По умолч. ${settings?.defaultWorkerPercent ?? 35}%`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Расходники по умолч. (%)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min="0"
                      max="100"
                      value={defaultConsumablesPercent}
                      onChange={(e) => setDefaultConsumablesPercent(e.target.value)}
                      className="input w-full"
                      placeholder={`По умолч. ${settings?.defaultConsumablesPercent ?? 20}%`}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-200 dark:border-gray-700 space-y-3">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Шаблон распределения прибыли партнёрам
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPartnerSplitMode('Equal30')}
                      className={`flex-1 py-2 px-3 text-xs sm:text-sm rounded-lg border font-medium transition-colors ${
                        partnerSplitMode === 'Equal30'
                          ? 'bg-primary-50 border-primary-500 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                          : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      Стандарт (30/30/30 + 10)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPartnerSplitMode('Custom')}
                      className={`flex-1 py-2 px-3 text-xs sm:text-sm rounded-lg border font-medium transition-colors ${
                        partnerSplitMode === 'Custom'
                          ? 'bg-primary-50 border-primary-500 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                          : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      Свои доли (напр. 40/25/25)
                    </button>
                  </div>

                  {partnerSplitMode === 'Custom' && (
                    <div className="p-3 bg-gray-50 dark:bg-gray-900/40 rounded-lg space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {[p1Name, p2Name, p3Name].map((pName, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => apply40Preset(idx)}
                            className="text-xs px-2.5 py-1 rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:border-primary-500"
                          >
                            40% → {pName} (остальным по 25%)
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div>
                          <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1 truncate">{p1Name} %</label>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.1"
                            min="0"
                            max="100"
                            value={p1Percent}
                            onChange={(e) => setP1Percent(e.target.value)}
                            className="input w-full text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1 truncate">{p2Name} %</label>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.1"
                            min="0"
                            max="100"
                            value={p2Percent}
                            onChange={(e) => setP2Percent(e.target.value)}
                            className="input w-full text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1 truncate">{p3Name} %</label>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.1"
                            min="0"
                            max="100"
                            value={p3Percent}
                            onChange={(e) => setP3Percent(e.target.value)}
                            className="input w-full text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Кубышка %</label>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.1"
                            min="0"
                            max="100"
                            value={reservePercent}
                            onChange={(e) => setReservePercent(e.target.value)}
                            className="input w-full text-sm"
                          />
                        </div>
                      </div>

                      <div className={`text-xs font-semibold ${Math.abs(customSum - 100) < 0.01 ? 'text-green-600' : 'text-red-600'}`}>
                        Сумма: {customSum}% {Math.abs(customSum - 100) < 0.01 ? '✓' : '(должно быть 100%)'}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4">
                  <button type="button" onClick={closeModal} className="btn btn-secondary w-full sm:w-auto">
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="btn btn-primary w-full sm:w-auto"
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? 'Сохранение...'
                      : editingService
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
