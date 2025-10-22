import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DollarSign, CreditCard, Wallet, Building, Users, X, Edit2 } from 'lucide-react';
import { apiService } from '../services/api';
import type { Balance, BalanceTransaction, User, PaySalaryRequest, PaymentType } from '../types/api';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

// Маппинг для строковых значений PaymentType из API
const paymentTypeLabels: Record<string, string> = {
  'BankTerminal': 'Банковский терминал',
  'Cash': 'Наличные',
  'Card': 'Карта',
  '1': 'Банковский терминал',
  '2': 'Наличные',
  '3': 'Карта',
};

const paymentTypeIcons: Record<string, any> = {
  'BankTerminal': Building,
  'Cash': Wallet,
  'Card': CreditCard,
  '1': Building,
  '2': Wallet,
  '3': CreditCard,
};

const paymentTypeColors: Record<string, string> = {
  'BankTerminal': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  'Cash': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  'Card': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  '1': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  '2': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  '3': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
};

const paymentTypeCardColors: Record<string, string> = {
  'BankTerminal': 'border-l-4 border-blue-500 bg-gradient-to-r from-blue-50 to-white dark:from-blue-900/20 dark:to-gray-800',
  'Cash': 'border-l-4 border-green-500 bg-gradient-to-r from-green-50 to-white dark:from-green-900/20 dark:to-gray-800',
  'Card': 'border-l-4 border-purple-500 bg-gradient-to-r from-purple-50 to-white dark:from-purple-900/20 dark:to-gray-800',
  '1': 'border-l-4 border-blue-500 bg-gradient-to-r from-blue-50 to-white dark:from-blue-900/20 dark:to-gray-800',
  '2': 'border-l-4 border-green-500 bg-gradient-to-r from-green-50 to-white dark:from-green-900/20 dark:to-gray-800',
  '3': 'border-l-4 border-purple-500 bg-gradient-to-r from-purple-50 to-white dark:from-purple-900/20 dark:to-gray-800',
};

const paymentTypeIconBg: Record<string, string> = {
  'BankTerminal': 'bg-blue-500 text-white',
  'Cash': 'bg-green-500 text-white',
  'Card': 'bg-purple-500 text-white',
  '1': 'bg-blue-500 text-white',
  '2': 'bg-green-500 text-white',
  '3': 'bg-purple-500 text-white',
};

export default function Expenses() {
  const [isPaySalaryModalOpen, setIsPaySalaryModalOpen] = useState(false);
  const [isEditFeeModalOpen, setIsEditFeeModalOpen] = useState(false);
  const [selectedBalance, setSelectedBalance] = useState<Balance | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterPaymentType, setFilterPaymentType] = useState<string>('all');
  const [filterEmployee, setFilterEmployee] = useState<string>('all');
  const queryClient = useQueryClient();
  const itemsPerPage = 10;

  const { data: balances = [], isLoading: balancesLoading } = useQuery<Balance[]>({
    queryKey: ['balances'],
    queryFn: () => apiService.getBalances(),
  });

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery<BalanceTransaction[]>({
    queryKey: ['balanceTransactions', dateFrom, dateTo],
    queryFn: () => apiService.getBalanceTransactions(dateFrom || undefined, dateTo || undefined),
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: () => apiService.getUsers(),
  });

  // Filter and paginate transactions
  const filteredTransactions = transactions.filter(transaction => {
    if (filterType !== 'all' && transaction.transactionType !== filterType) return false;
    if (filterPaymentType !== 'all' && transaction.paymentType !== filterPaymentType) return false;
    if (filterEmployee !== 'all' && transaction.username !== filterEmployee) return false;
    return true;
  });

  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const paySalaryMutation = useMutation({
    mutationFn: (data: PaySalaryRequest) => apiService.paySalary(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balances'] });
      queryClient.invalidateQueries({ queryKey: ['balanceTransactions'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsPaySalaryModalOpen(false);
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Ошибка при выплате зарплаты');
    },
  });

  const updateFeeMutation = useMutation({
    mutationFn: ({ id, feePercent }: { id: number; feePercent: number }) => 
      apiService.updateAcquiringFee(id, feePercent),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balances'] });
      setIsEditFeeModalOpen(false);
      setSelectedBalance(null);
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Ошибка при обновлении процента эквайринга');
    },
  });

  const handlePaySalary = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const data: PaySalaryRequest = {
      userId: Number(formData.get('userId')),
      amount: Number(formData.get('amount')),
      paymentType: Number(formData.get('paymentType')) as PaymentType,
      description: formData.get('description') as string || undefined,
    };

    if (window.confirm(`Выплатить ${data.amount}₽ сотруднику?`)) {
      paySalaryMutation.mutate(data);
    }
  };

  const totalBalance = balances.reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Расходы и баланс</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Управление финансами детейлинга</p>
        </div>
        <button
          onClick={() => setIsPaySalaryModalOpen(true)}
          className="btn btn-primary mt-4 sm:mt-0"
        >
          <Users className="h-5 w-5 mr-2" />
          Выплатить зарплату
        </button>
      </div>

      {/* Total Balance */}
      <div className="card bg-gradient-to-r from-primary-500 to-primary-600 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-primary-100">Общий баланс</p>
            <p className="text-3xl font-bold mt-1">₽{totalBalance.toLocaleString()}</p>
          </div>
          <div className="p-4 bg-white bg-opacity-20 rounded-lg">
            <DollarSign className="h-8 w-8" />
          </div>
        </div>
      </div>

      {/* Balances by Payment Type */}
      <div className="mb-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Балансы по типам оплаты</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Текущее состояние счетов детейлинг-центра</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {balancesLoading ? (
          <div className="col-span-3 text-center py-8">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
          </div>
        ) : (
          balances.map((balance) => {
            const paymentTypeKey = String(balance.paymentType);
            const Icon = paymentTypeIcons[paymentTypeKey] || DollarSign;
            return (
              <div 
                key={balance.id} 
                className={`card ${paymentTypeCardColors[paymentTypeKey] || ''} hover:shadow-lg transition-shadow duration-200`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={`p-4 rounded-xl shadow-md ${paymentTypeIconBg[paymentTypeKey] || 'bg-gray-500 text-white'}`}>
                      <Icon className="h-7 w-7" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                        {paymentTypeLabels[paymentTypeKey] || 'Неизвестный тип'}
                      </p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                        ₽{balance.amount.toLocaleString()}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Эквайринг: <span className="font-semibold text-orange-600 dark:text-orange-400">{balance.acquiringFeePercent}%</span>
                        </p>
                        <button
                          onClick={() => {
                            setSelectedBalance(balance);
                            setIsEditFeeModalOpen(true);
                          }}
                          className="text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                          title="Изменить процент эквайринга"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {balance.updatedAt ? `Обновлено: ${format(new Date(balance.updatedAt), 'dd.MM.yyyy HH:mm', { locale: ru })}` : ''}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Transactions Filter */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Фильтр транзакций</h2>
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
      </div>

      {/* Transactions History */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">История транзакций</h2>
        
        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Тип транзакции
            </label>
            <select
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                setCurrentPage(1);
              }}
              className="input w-full"
            >
              <option value="all">Все типы</option>
              <option value="Income">Доход</option>
              <option value="Expense">Расход</option>
              <option value="SalaryPayment">Зарплата</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Способ оплаты
            </label>
            <select
              value={filterPaymentType}
              onChange={(e) => {
                setFilterPaymentType(e.target.value);
                setCurrentPage(1);
              }}
              className="input w-full"
            >
              <option value="all">Все способы</option>
              <option value="BankTerminal">Банковский терминал</option>
              <option value="Cash">Наличные</option>
              <option value="Card">Карта</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Сотрудник
            </label>
            <select
              value={filterEmployee}
              onChange={(e) => {
                setFilterEmployee(e.target.value);
                setCurrentPage(1);
              }}
              className="input w-full"
            >
              <option value="all">Все сотрудники</option>
              {users.filter(u => u.role === 'Worker').map(user => (
                <option key={user.id} value={user.username}>{user.username}</option>
              ))}
            </select>
          </div>
        </div>
        
        {transactionsLoading ? (
          <div className="text-center py-8">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">Нет транзакций за выбранный период</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Дата
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Тип
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Способ оплаты
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Описание
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Сотрудник
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Сумма
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {paginatedTransactions.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {transaction.createdAt ? format(new Date(transaction.createdAt), 'dd.MM.yyyy HH:mm', { locale: ru }) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        transaction.transactionType === 'Income' 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                          : transaction.transactionType === 'SalaryPayment'
                          ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                          : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                      }`}>
                        {transaction.transactionType === 'Income' ? 'Доход' : 
                         transaction.transactionType === 'SalaryPayment' ? 'Зарплата' : 'Расход'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${paymentTypeColors[String(transaction.paymentType)] || 'bg-gray-100 text-gray-800'}`}>
                        {paymentTypeLabels[String(transaction.paymentType)] || 'Неизвестно'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                      {transaction.description || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {transaction.username ? 
                        `${transaction.username}${transaction.name ? ` (${transaction.name})` : ''}` 
                        : '-'}
                    </td>
                    <td className={`px-6 py-4 whitespace-nowrap text-right text-sm font-medium ${
                      transaction.amount >= 0 
                        ? 'text-green-600 dark:text-green-400' 
                        : 'text-red-600 dark:text-red-400'
                    }`}>
                      {transaction.amount >= 0 ? '+' : ''}₽{Math.abs(transaction.amount).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {/* Pagination */}
            {filteredTransactions.length > itemsPerPage && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-700">
                <div className="text-sm text-gray-700 dark:text-gray-300">
                  Показано {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, filteredTransactions.length)} из {filteredTransactions.length}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Назад
                  </button>
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`px-3 py-1 text-sm rounded-md ${
                          currentPage === page
                            ? 'bg-primary-600 text-white'
                            : 'border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Вперед
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pay Salary Modal */}
      {isPaySalaryModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Выплата зарплаты</h2>
                <button
                  onClick={() => setIsPaySalaryModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handlePaySalary} className="space-y-4">
                <div>
                  <label htmlFor="userId" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Сотрудник *
                  </label>
                  <select
                    id="userId"
                    name="userId"
                    required
                    className="input w-full"
                  >
                    <option value="">Выберите сотрудника</option>
                    {users
                      .filter(user => (user.balance || 0) > 0)
                      .map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.username}{user.name ? ` (${user.name})` : ''} - Баланс: ₽{(user.balance || 0).toLocaleString()}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Сумма *
                  </label>
                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    className="input w-full"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label htmlFor="paymentType" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Способ оплаты *
                  </label>
                  <select
                    id="paymentType"
                    name="paymentType"
                    required
                    className="input w-full"
                  >
                    <option value="">Выберите способ оплаты</option>
                    {Object.entries(paymentTypeLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Описание
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    rows={3}
                    className="input w-full"
                    placeholder="Необязательное описание"
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsPaySalaryModalOpen(false)}
                    className="btn btn-secondary"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={paySalaryMutation.isPending}
                    className="btn btn-primary"
                  >
                    {paySalaryMutation.isPending ? 'Выплата...' : 'Выплатить'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Acquiring Fee Modal */}
      {isEditFeeModalOpen && selectedBalance && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Изменить процент эквайринга</h2>
                <button
                  onClick={() => {
                    setIsEditFeeModalOpen(false);
                    setSelectedBalance(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const feePercent = Number(formData.get('feePercent'));
                
                if (window.confirm(`Установить процент эквайринга ${feePercent}% для "${paymentTypeLabels[String(selectedBalance.paymentType)]}"?`)) {
                  updateFeeMutation.mutate({ id: selectedBalance.id, feePercent });
                }
              }} className="space-y-4">
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Тип оплаты:</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {paymentTypeLabels[String(selectedBalance.paymentType)]}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Текущий процент:</p>
                  <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                    {selectedBalance.acquiringFeePercent}%
                  </p>
                </div>

                <div>
                  <label htmlFor="feePercent" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Новый процент эквайринга *
                  </label>
                  <input
                    id="feePercent"
                    name="feePercent"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    required
                    defaultValue={selectedBalance.acquiringFeePercent}
                    className="input w-full"
                    placeholder="0.00"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Процент комиссии, который будет удерживаться при оплате заказа
                  </p>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditFeeModalOpen(false);
                      setSelectedBalance(null);
                    }}
                    className="btn btn-secondary"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={updateFeeMutation.isPending}
                    className="btn btn-primary"
                  >
                    {updateFeeMutation.isPending ? 'Сохранение...' : 'Сохранить'}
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
