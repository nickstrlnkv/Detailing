import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, User, X, Eye, EyeOff, Users as UsersIcon } from 'lucide-react';
import { apiService } from '../services/api';
import type { User as UserType, CreateUserRequest, PartnerSetupStatus } from '../types/api';
import { UserRole } from '../types/api';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { useAuthStore } from '../store/authStore';
import PartnerSetupModal from '../components/PartnerSetupModal';

const roleLabels: Record<UserRole, string> = {
  [UserRole.Owner]: 'Владелец',
  [UserRole.Admin]: 'Администратор',
  [UserRole.Accountant]: 'Бухгалтер',
  [UserRole.Worker]: 'Работник',
};

const roleColors: Record<UserRole, string> = {
  [UserRole.Owner]: 'bg-purple-100 text-purple-800',
  [UserRole.Admin]: 'bg-blue-100 text-blue-800',
  [UserRole.Accountant]: 'bg-green-100 text-green-800',
  [UserRole.Worker]: 'bg-gray-100 text-gray-800',
};

export default function Settings() {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPartnerSetupOpen, setIsPartnerSetupOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [clickCount, setClickCount] = useState(0);
  const [showSecret, setShowSecret] = useState(false);
  const [clickTimeout, setClickTimeout] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { username: currentUsername, role: currentRole } = useAuthStore();

  const handleVersionClick = () => {
    if (clickTimeout) {
      clearTimeout(clickTimeout);
    }

    const newCount = clickCount + 1;
    setClickCount(newCount);

    if (false) {
      setShowSecret(true);
      setClickCount(0);
    } else {
      const timeout = window.setTimeout(() => {
        setClickCount(0);
      }, 1000);
      setClickTimeout(timeout);
    }
  };

  const { data: users = [], isLoading } = useQuery<UserType[]>({
    queryKey: ['users'],
    queryFn: () => apiService.getUsers(),
  });

  const { data: partnerSetupStatus } = useQuery<PartnerSetupStatus>({
    queryKey: ['partnerSetupStatus'],
    queryFn: () => apiService.getPartnerSetupStatus(),
    enabled: currentRole === 'Owner' || currentRole === 'Admin',
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateUserRequest) => apiService.createUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsModalOpen(false);
      setEditingUser(null);
    },
    onError: (error) => {
      console.error('Ошибка при создании пользователя:', error);
      alert('Ошибка при создании пользователя. Проверьте консоль для деталей.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CreateUserRequest> }) =>
      apiService.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsModalOpen(false);
      setEditingUser(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiService.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const password = formData.get('password') as string;
    const name = formData.get('name') as string;
    const commissionPercentStr = formData.get('commissionPercent') as string;
    const commissionPercent = commissionPercentStr ? parseFloat(commissionPercentStr) : 0;

    const data: CreateUserRequest = {
      username: formData.get('username') as string,
      name: name || undefined,
      password: password,
      role: formData.get('role') as UserRole,
      commissionPercent: commissionPercent,
    };

    if (editingUser) {
      // Only include password if it was changed
      const updateData: Partial<CreateUserRequest> = {
        username: data.username,
        name: name || undefined,
        role: data.role,
        commissionPercent: commissionPercent,
      };
      if (password) {
        updateData.password = password;
      }
      updateMutation.mutate({ id: editingUser.id, data: updateData });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (user: UserType) => {
    setEditingUser(user);
    setIsModalOpen(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('Вы уверены, что хотите удалить этого пользователя?')) {
      deleteMutation.mutate(id);
    }
  };

  const canManageUsers = currentRole === 'Owner' || currentRole === 'Admin';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Настройки</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Управление пользователями и системой</p>
        </div>
        {canManageUsers && (
          <div className="flex flex-col sm:flex-row gap-2 mt-4 sm:mt-0">
            <button
              onClick={() => setIsPartnerSetupOpen(true)}
              className="btn btn-secondary"
            >
              <UsersIcon className="h-5 w-5 mr-2" />
              {partnerSetupStatus?.isConfigured ? 'Партнёры (3 совладельца)' : 'Настроить партнёров'}
            </button>
            <button
              onClick={() => {
                setEditingUser(null);
                setIsModalOpen(true);
              }}
              className="btn btn-primary"
            >
              <Plus className="h-5 w-5 mr-2" />
              Добавить пользователя
            </button>
          </div>
        )}
      </div>

      {/* Current user info */}
      <div className="card bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800">
        <div className="flex items-center">
          <div className="p-3 bg-primary-100 dark:bg-primary-800 rounded-lg">
            <User className="h-6 w-6 text-primary-600 dark:text-primary-400" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Текущий пользователь</p>
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{currentUsername}</p>
            <span className={`inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full ${roleColors[currentRole as UserRole]}`}>
              {roleLabels[currentRole as UserRole]}
            </span>
          </div>
        </div>
      </div>

      {/* Users list - скрыто для Worker */}
      {currentRole !== 'Worker' && (
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Пользователи системы</h2>
        {isLoading ? (
          <div className="text-center py-8">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">Пользователи не найдены</p>
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="md:hidden space-y-3">
              {users.map((user) => (
                <div key={user.id} className="p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-900/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-gray-900 dark:text-gray-100">
                        {user.name ? `${user.name} (${user.username})` : user.username}
                      </div>
                      <span className={`inline-block mt-1 px-2 py-0.5 text-xs font-medium rounded-full ${roleColors[user.role]}`}>
                        {roleLabels[user.role]}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-green-600 dark:text-green-400">
                        ₽{(user.balance ?? 0).toLocaleString()}
                      </div>
                      {user.commissionPercent !== undefined && user.commissionPercent !== null && (
                        <div className="text-xs text-gray-500">Ставка: {user.commissionPercent}%</div>
                      )}
                    </div>
                  </div>
                  {canManageUsers && (
                    <div className="flex justify-end gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                      <button
                        onClick={() => handleEdit(user)}
                        className="px-3 py-1.5 text-xs bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-primary-600 flex items-center gap-1"
                      >
                        <Edit2 className="h-3.5 w-3.5" /> Изменить
                      </button>
                      {user.username !== currentUsername && (
                        <button
                          onClick={() => handleDelete(user.id)}
                          className="px-3 py-1.5 text-xs bg-red-50 dark:bg-red-900/20 rounded-lg text-red-600 flex items-center gap-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Удалить
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Пользователь
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Настоящее имя
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Роль
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Процент от прибыли
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Баланс
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Дата создания
                  </th>
                  {canManageUsers && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Действия
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <User className="h-5 w-5 text-gray-400 dark:text-gray-500 mr-3" />
                        <div className="text-sm font-medium">
                          {(currentRole === 'Owner' || currentRole === 'Admin') && user.username !== currentUsername ? (
                            <button
                              onClick={() => navigate(`/user-profile/${user.id}`)}
                              className="text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 hover:underline"
                            >
                              {user.username}
                            </button>
                          ) : (
                            <span className="text-gray-900 dark:text-gray-100">{user.username}</span>
                          )}
                          {user.username === currentUsername && (
                            <span className="ml-2 text-xs text-primary-600">(Вы)</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {user.name || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${roleColors[user.role]}`}>
                        {roleLabels[user.role]}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {user.commissionPercent !== undefined && user.commissionPercent !== null 
                        ? `${user.commissionPercent}%` 
                        : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600 dark:text-green-400">
                      {user.balance !== undefined && user.balance !== null 
                        ? `₽${user.balance.toLocaleString()}` 
                        : '₽0'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {user.createdAt ? format(new Date(user.createdAt), 'dd.MM.yyyy HH:mm', { locale: ru }) : '-'}
                    </td>
                    {canManageUsers && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleEdit(user)}
                          className="text-primary-600 hover:text-primary-900 mr-4"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        {user.username !== currentUsername && (
                          <button
                            onClick={() => handleDelete(user.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
      )}

      {/* System info */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Информация о системе</h2>
        <div className="space-y-3 text-sm">
          <div 
            className="flex justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 rounded transition-colors"
            onClick={handleVersionClick}
          >
            <span className="text-gray-600 dark:text-gray-400">Версия системы:</span>
            <span className="font-medium text-gray-900 dark:text-gray-100">1.0.0</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Всего пользователей:</span>
            <span className="font-medium text-gray-900 dark:text-gray-100">{users.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">API статус:</span>
            <span className="font-medium text-green-600 dark:text-green-400">Активен</span>
          </div>
        </div>
      </div>

      {/* Secret Message Alert */}
      {showSecret && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6 relative animate-fade-in">
            <button
              onClick={() => setShowSecret(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="text-center">
              <div className="mb-4">
                <span className="text-4xl">💝</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                Hidden in the backlog
              </h3>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Код писал, кофе пил, каждую деталь делал с мыслью о тебе, З. 
                Создавал порядок для бизнеса, а в сердце всё равно хаос.
              </p>
              <button
                onClick={() => setShowSecret(false)}
                className="mt-6 btn btn-primary w-full"
              >
                ❤️ Забыть
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  {editingUser ? 'Редактировать пользователя' : 'Добавить пользователя'}
                </h2>
                <button
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingUser(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Имя пользователя *
                  </label>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    required
                    defaultValue={editingUser?.username}
                    className="input w-full"
                  />
                </div>

                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Настоящее имя
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    defaultValue={editingUser?.name || ''}
                    className="input w-full"
                    placeholder="Иван, Петр, Алексей..."
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Настоящее имя пользователя для отображения в отчетах
                  </p>
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Пароль {editingUser && '(оставьте пустым, чтобы не менять)'}
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required={!editingUser}
                      className="input w-full pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="role" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Роль *
                  </label>
                  <select
                    id="role"
                    name="role"
                    required
                    defaultValue={editingUser?.role}
                    className="input w-full"
                  >
                    {Object.entries(roleLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="commissionPercent" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Процент от прибыли (%)
                  </label>
                  <input
                    id="commissionPercent"
                    name="commissionPercent"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    defaultValue={editingUser?.commissionPercent || 0}
                    className="input w-full"
                    placeholder="0"
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Процент от чистой прибыли заказа, который получит работник
                  </p>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingUser(null);
                    }}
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
                      : editingUser
                      ? 'Сохранить'
                      : 'Добавить'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      <PartnerSetupModal
        isOpen={isPartnerSetupOpen}
        onClose={() => setIsPartnerSetupOpen(false)}
        allowSkip={true}
      />
    </div>
  );
}
