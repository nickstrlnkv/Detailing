import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DollarSign, CreditCard, Wallet, Building, Landmark, Users, X, Edit2, Calculator, RotateCcw, Plus, Trash2 } from 'lucide-react';
import { apiService } from '../services/api';
import type { Balance, BalanceTransaction, User, PaySalaryRequest, CalculateMonthRequest, CalculateMonthResult, BalanceSource } from '../types/api';
import { PaymentType } from '../types/api';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import ExpensesV2Sections from '../components/ExpensesV2Sections';

// Маппинг для строковых значений PaymentType из API
const paymentTypeLabels: Record<string, string> = {
  'BankTerminal': 'Банковский терминал',
  'Cash': 'Наличные',
  'Card': 'Карта',
  'SettlementAccount': 'Расчётный счёт',
  '1': 'Банковский терминал',
  '2': 'Наличные',
  '3': 'Карта',
  '4': 'Расчётный счёт',
};

const paymentTypeIcons: Record<string, any> = {
  'BankTerminal': Building,
  'Cash': Wallet,
  'Card': CreditCard,
  'SettlementAccount': Landmark,
  '1': Building,
  '2': Wallet,
  '3': CreditCard,
  '4': Landmark,
};

const paymentTypeColors: Record<string, string> = {
  'BankTerminal': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  'Cash': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  'Card': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  'SettlementAccount': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
  '1': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  '2': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  '3': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  '4': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
};

const paymentTypeCardColors: Record<string, string> = {
  'BankTerminal': 'border-l-4 border-blue-500 bg-gradient-to-r from-blue-50 to-white dark:from-blue-900/20 dark:to-gray-800',
  'Cash': 'border-l-4 border-green-500 bg-gradient-to-r from-green-50 to-white dark:from-green-900/20 dark:to-gray-800',
  'Card': 'border-l-4 border-purple-500 bg-gradient-to-r from-purple-50 to-white dark:from-purple-900/20 dark:to-gray-800',
  'SettlementAccount': 'border-l-4 border-indigo-500 bg-gradient-to-r from-indigo-50 to-white dark:from-indigo-900/20 dark:to-gray-800',
  '1': 'border-l-4 border-blue-500 bg-gradient-to-r from-blue-50 to-white dark:from-blue-900/20 dark:to-gray-800',
  '2': 'border-l-4 border-green-500 bg-gradient-to-r from-green-50 to-white dark:from-green-900/20 dark:to-gray-800',
  '3': 'border-l-4 border-purple-500 bg-gradient-to-r from-purple-50 to-white dark:from-purple-900/20 dark:to-gray-800',
  '4': 'border-l-4 border-indigo-500 bg-gradient-to-r from-indigo-50 to-white dark:from-indigo-900/20 dark:to-gray-800',
};

const paymentTypeIconBg: Record<string, string> = {
  'BankTerminal': 'bg-blue-500 text-white',
  'Cash': 'bg-green-500 text-white',
  'Card': 'bg-purple-500 text-white',
  'SettlementAccount': 'bg-indigo-500 text-white',
  '1': 'bg-blue-500 text-white',
  '2': 'bg-green-500 text-white',
  '3': 'bg-purple-500 text-white',
  '4': 'bg-indigo-500 text-white',
};

export default function Expenses() {
  const [isPaySalaryModalOpen, setIsPaySalaryModalOpen] = useState(false);
  const [isEditFeeModalOpen, setIsEditFeeModalOpen] = useState(false);
  const [isCalculateMonthModalOpen, setIsCalculateMonthModalOpen] = useState(false);
  const [calculateMonthResult, setCalculateMonthResult] = useState<CalculateMonthResult | null>(null);
  const [balanceSources, setBalanceSources] = useState<BalanceSource[]>([]);
  const [selectedBalance, setSelectedBalance] = useState<Balance | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterPaymentType, setFilterPaymentType] = useState<string>('all');
  const [filterEmployee, setFilterEmployee] = useState<string>('all');
  const [showProfitTooltip, setShowProfitTooltip] = useState(false);
  const [showSalaryTooltip, setShowSalaryTooltip] = useState(false);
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

  const calculateMonthMutation = useMutation({
    mutationFn: (data: CalculateMonthRequest) => apiService.calculateMonth(data),
    onSuccess: (result: CalculateMonthResult) => {
      queryClient.invalidateQueries({ queryKey: ['balances'] });
      queryClient.invalidateQueries({ queryKey: ['balanceTransactions'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setCalculateMonthResult(result);
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Ошибка при расчете месяца');
    },
  });

  const resetBalancesMutation = useMutation({
    mutationFn: () => apiService.resetAllBalances(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balances'] });
      alert('Все балансы обнулены');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Ошибка при обнулении балансов');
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
  
  // Расчет статистики на основе отфильтрованных транзакций
  const totalRevenue = filteredTransactions
    .filter(t => t.transactionType === 'Income')
    .reduce((sum, t) => sum + t.amount, 0);
  
  // Расходы = только Expense (расходники и прочие расходы), БЕЗ зарплат
  const totalExpenses = Math.abs(filteredTransactions
    .filter(t => t.transactionType === 'Expense')
    .reduce((sum, t) => sum + t.amount, 0));
  
  // Уже выплаченные зарплаты за период
  const paidSalaries = Math.abs(filteredTransactions
    .filter(t => t.transactionType === 'SalaryPayment')
    .reduce((sum, t) => sum + t.amount, 0));
  
  // Потенциальные выплаты зарплат (накопленный баланс работников)
  const pendingSalaries = users
    .filter(u => u.role === 'Worker')
    .reduce((sum, u) => sum + (u.balance || 0), 0);
  
  // Чистая прибыль = Выручка - Расходы - Выплаченные зарплаты - Потенциальные зарплаты
  const netProfit = totalRevenue - totalExpenses - paidSalaries - pendingSalaries;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Расходы и баланс</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Управление финансами детейлинга</p>
        </div>
        <div className="flex gap-2 mt-4 sm:mt-0">
          <button
            onClick={() => setIsCalculateMonthModalOpen(true)}
            className="btn btn-primary"
          >
            <Calculator className="h-5 w-5 mr-2" />
            Рассчитать месяц
          </button>
          <button
            onClick={() => setIsPaySalaryModalOpen(true)}
            className="btn btn-primary"
          >
            <Users className="h-5 w-5 mr-2" />
            Выплатить зарплату
          </button>
        </div>
      </div>

      {/* Total Balance */}
      <div className="card bg-gradient-to-r from-primary-500 to-primary-600 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-primary-100">Общий баланс</p>
            <p className="text-3xl font-bold mt-1">₽{totalBalance.toLocaleString()}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (window.confirm('Вы уверены, что хотите обнулить все балансы? Это действие нельзя отменить.')) {
                  resetBalancesMutation.mutate();
                }
              }}
              className="p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg transition-colors"
              title="Обнулить все балансы"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
            <div className="p-4 bg-white bg-opacity-20 rounded-lg">
              <DollarSign className="h-8 w-8" />
            </div>
          </div>
        </div>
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

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Revenue */}
        <div className="card bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-700 dark:text-green-400">Общая выручка</p>
              <p className="text-3xl font-bold text-green-900 dark:text-green-100 mt-1">
                ₽{totalRevenue.toLocaleString()}
              </p>
              <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                За выбранный период
              </p>
            </div>
            <div className="p-3 bg-green-500 rounded-lg">
              <DollarSign className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="card bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-red-700 dark:text-red-400">Расходы</p>
              <p className="text-3xl font-bold text-red-900 dark:text-red-100 mt-1">
                ₽{totalExpenses.toLocaleString()}
              </p>
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                Расходники и прочее
              </p>
            </div>
            <div className="p-3 bg-red-500 rounded-lg">
              <Wallet className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>

        {/* Pending Salaries */}
        <div 
          className="card bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 border-l-4 border-orange-500 relative cursor-help"
          onMouseEnter={() => setShowSalaryTooltip(true)}
          onMouseLeave={() => setShowSalaryTooltip(false)}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-700 dark:text-orange-400">К выплате зарплат</p>
              <p className="text-3xl font-bold text-orange-900 dark:text-orange-100 mt-1">
                ₽{pendingSalaries.toLocaleString()}
              </p>
              <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                Накоплено работниками
              </p>
            </div>
            <div className="p-3 bg-orange-500 rounded-lg">
              <Users className="h-8 w-8 text-white" />
            </div>
          </div>

          {/* Tooltip */}
          {showSalaryTooltip && (
            <div className="absolute z-50 bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-80">
              <div className="bg-gray-900 dark:bg-gray-700 text-white rounded-lg shadow-xl p-4">
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-3 h-3 bg-gray-900 dark:bg-gray-700"></div>
                <h4 className="font-semibold text-sm mb-3 border-b border-gray-700 dark:border-gray-600 pb-2">
                  Накопленные зарплаты работников
                </h4>
                <div className="space-y-2 text-sm max-h-64 overflow-y-auto">
                  {users
                    .filter(u => u.role === 'Worker' && (u.balance || 0) > 0)
                    .sort((a, b) => (b.balance || 0) - (a.balance || 0))
                    .map((user) => (
                      <div key={user.id} className="flex justify-between items-center py-1">
                        <span className="text-gray-300 truncate mr-2">
                          {user.username}{user.name ? ` (${user.name})` : ''}
                        </span>
                        <span className="font-semibold text-orange-400 whitespace-nowrap">
                          ₽{(user.balance || 0).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  {users.filter(u => u.role === 'Worker' && (u.balance || 0) > 0).length === 0 && (
                    <div className="text-center text-gray-400 py-2">
                      Нет накопленных зарплат
                    </div>
                  )}
                  <div className="border-t border-gray-700 dark:border-gray-600 pt-2 mt-2">
                    <div className="flex justify-between items-center font-bold">
                      <span>Всего к выплате:</span>
                      <span className="text-orange-400">
                        ₽{pendingSalaries.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Net Profit */}
        <div 
          className={`card bg-gradient-to-br relative cursor-help ${
            netProfit >= 0 
              ? 'from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-l-4 border-blue-500'
              : 'from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-l-4 border-purple-500'
          }`}
          onMouseEnter={() => setShowProfitTooltip(true)}
          onMouseLeave={() => setShowProfitTooltip(false)}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${
                netProfit >= 0 
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-purple-700 dark:text-purple-400'
              }`}>
                Чистая прибыль
              </p>
              <p className={`text-3xl font-bold mt-1 ${
                netProfit >= 0 
                  ? 'text-blue-900 dark:text-blue-100'
                  : 'text-purple-900 dark:text-purple-100'
              }`}>
                {netProfit >= 0 ? '+' : ''}₽{netProfit.toLocaleString()}
              </p>
              <p className={`text-xs mt-1 ${
                netProfit >= 0 
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-purple-600 dark:text-purple-400'
              }`}>
                С учетом всех расходов и зарплат
              </p>
            </div>
            <div className={`p-3 rounded-lg ${
              netProfit >= 0 ? 'bg-blue-500' : 'bg-purple-500'
            }`}>
              <DollarSign className="h-8 w-8 text-white" />
            </div>
          </div>

          {/* Tooltip */}
          {showProfitTooltip && (
            <div className="absolute z-50 bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-80">
              <div className="bg-gray-900 dark:bg-gray-700 text-white rounded-lg shadow-xl p-4">
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-3 h-3 bg-gray-900 dark:bg-gray-700"></div>
                <h4 className="font-semibold text-sm mb-3 border-b border-gray-700 dark:border-gray-600 pb-2">
                  Расчет чистой прибыли
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Выручка:</span>
                    <span className="font-semibold text-green-400">+₽{totalRevenue.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Расходы:</span>
                    <span className="font-semibold text-red-400">-₽{totalExpenses.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Выплачено зарплат:</span>
                    <span className="font-semibold text-red-400">-₽{paidSalaries.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">К выплате зарплат:</span>
                    <span className="font-semibold text-orange-400">-₽{pendingSalaries.toLocaleString()}</span>
                  </div>
                  <div className="border-t border-gray-700 dark:border-gray-600 pt-2 mt-2">
                    <div className="flex justify-between items-center font-bold">
                      <span>Итого:</span>
                      <span className={netProfit >= 0 ? 'text-blue-400' : 'text-purple-400'}>
                        {netProfit >= 0 ? '+' : ''}₽{netProfit.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Balances by Payment Type */}
      <div className="mb-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Балансы по типам оплаты</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Текущее состояние счетов детейлинг-центра</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {balancesLoading ? (
          <div className="col-span-4 text-center py-8">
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
                  <div className="flex items-center space-x-3">
                    <div className={`p-3 rounded-xl shadow-md ${paymentTypeIconBg[paymentTypeKey] || 'bg-gray-500 text-white'}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                        {paymentTypeLabels[paymentTypeKey] || 'Неизвестный тип'}
                      </p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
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
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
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

      {/* V2 Sections: Settings, 4-way Profit Distribution, Consumables Fund, Trainings, Personal Expenses */}
      <ExpensesV2Sections dateFrom={dateFrom} dateTo={dateTo} />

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
              <option value="TrainingIncome">Обучение</option>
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
              <option value="SettlementAccount">Расчётный счёт</option>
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
          <div>
            {/* Mobile cards */}
            <div className="md:hidden space-y-2.5">
              {paginatedTransactions.map((transaction) => (
                <div key={transaction.id} className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                      transaction.transactionType === 'Income'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                        : transaction.transactionType === 'TrainingIncome'
                        ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300'
                        : transaction.transactionType === 'SalaryPayment'
                        ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                    }`}>
                      {transaction.transactionType === 'Income' ? 'Доход' :
                       transaction.transactionType === 'TrainingIncome' ? 'Обучение' :
                       transaction.transactionType === 'SalaryPayment' ? 'Зарплата' : 'Расход'}
                    </span>
                    <span className={`text-sm font-bold ${
                      transaction.amount >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.amount >= 0 ? '+' : ''}₽{Math.abs(transaction.amount).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-gray-900 dark:text-gray-100 font-medium">
                    {transaction.description || '-'}
                  </div>
                  <div className="flex items-center justify-between text-gray-500">
                    <span>{paymentTypeLabels[String(transaction.paymentType)] || 'Неизвестно'}</span>
                    <span>{transaction.createdAt ? format(new Date(transaction.createdAt), 'dd.MM.yyyy HH:mm', { locale: ru }) : '-'}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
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
                          : transaction.transactionType === 'TrainingIncome'
                          ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300'
                          : transaction.transactionType === 'SalaryPayment'
                          ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                          : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                      }`}>
                        {transaction.transactionType === 'Income' ? 'Доход' : 
                         transaction.transactionType === 'TrainingIncome' ? 'Обучение' :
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
            </div>
            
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
                    <option value={PaymentType.Cash}>Наличные</option>
                    <option value={PaymentType.BankTerminal}>Банковский терминал</option>
                    <option value={PaymentType.Card}>Карта</option>
                    <option value={PaymentType.SettlementAccount}>Расчётный счёт</option>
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

      {/* Calculate Month Modal */}
      {isCalculateMonthModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Рассчитать месяц</h2>
                <button
                  onClick={() => {
                    setIsCalculateMonthModalOpen(false);
                    setCalculateMonthResult(null);
                    setBalanceSources([]);
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {!calculateMonthResult ? (
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  
                  const workersWithBalance = users.filter(u => u.role === 'Worker' && (u.balance || 0) > 0);
                  const totalPending = workersWithBalance.reduce((sum, u) => sum + (u.balance || 0), 0);

                  if (workersWithBalance.length === 0) {
                    alert('Нет работников с накопленным балансом для выплаты');
                    return;
                  }

                  // Используем balanceSources если они указаны, иначе старый способ
                  const data: CalculateMonthRequest = {
                    balanceSources: balanceSources.length > 0 ? balanceSources : undefined,
                    paymentType: balanceSources.length === 0 ? Number(formData.get('paymentType')) as PaymentType : undefined,
                    description: formData.get('description') as string || undefined,
                    resetBalancesAfterPayment: formData.get('resetBalancesAfterPayment') === 'on',
                  };

                  if (balanceSources.length > 0) {
                    const totalFromSources = balanceSources.reduce((sum, s) => sum + s.amount, 0);
                    if (totalFromSources <= 0) {
                      alert('Укажите суммы для списания со счетов');
                      return;
                    }
                  } else if (!data.paymentType) {
                    alert('Выберите способ оплаты или добавьте счета для списания');
                    return;
                  }

                  const sourcesText = balanceSources.length > 0 
                    ? balanceSources.map(s => `${paymentTypeLabels[String(s.paymentType)]}: ${s.amount.toLocaleString()}₽`).join(', ')
                    : paymentTypeLabels[String(data.paymentType)];

                  if (window.confirm(
                    `Выплатить зарплаты ${workersWithBalance.length} работникам на сумму ${totalPending.toLocaleString()}₽?\n` +
                    `Списание со счетов: ${sourcesText}\n` +
                    (data.resetBalancesAfterPayment ? 'После выплаты все балансы будут обнулены.' : '')
                  )) {
                    calculateMonthMutation.mutate(data);
                  }
                }} className="space-y-4">
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                    <p className="text-sm text-blue-800 dark:text-blue-300">
                      <strong>Внимание:</strong> Эта операция выплатит зарплаты всем работникам с накопленным балансом.
                      {pendingSalaries > 0 && (
                        <span className="block mt-2">
                          К выплате: <strong>{pendingSalaries.toLocaleString()}₽</strong> ({users.filter(u => u.role === 'Worker' && (u.balance || 0) > 0).length} работников)
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Выбор нескольких счетов */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Счета для списания *
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setBalanceSources([...balanceSources, { paymentType: PaymentType.Cash, amount: 0 }]);
                        }}
                        className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-1"
                      >
                        <Plus className="h-4 w-4" />
                        Добавить счет
                      </button>
                    </div>
                    
                    {balanceSources.length === 0 ? (
                      <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                          Нажмите "Добавить счет" чтобы указать счета для списания
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                          Или используйте старый способ выбора одного счета ниже
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {balanceSources.map((source, index) => {
                          const balance = balances.find(b => {
                            const balanceType = String(b.paymentType);
                            const sourceType = String(source.paymentType);
                            return balanceType === sourceType || 
                                   (balanceType === 'BankTerminal' && sourceType === '1') ||
                                   (balanceType === 'Cash' && sourceType === '2') ||
                                   (balanceType === 'Card' && sourceType === '3') ||
                                   (balanceType === 'SettlementAccount' && sourceType === '4');
                          });
                          const availableAmount = balance?.amount || 0;
                          
                          return (
                            <div key={index} className="flex gap-2 items-start p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                              <div className="flex-1">
                                <select
                                  value={source.paymentType}
                                  onChange={(e) => {
                                    const newSources = [...balanceSources];
                                    newSources[index].paymentType = Number(e.target.value) as PaymentType;
                                    setBalanceSources(newSources);
                                  }}
                                  className="input w-full mb-2"
                                >
                                  {Object.entries(paymentTypeLabels).filter(([key]) => !isNaN(Number(key))).map(([value, label]) => {
                                    const optionBalance = balances.find(b => {
                                      const balanceType = String(b.paymentType);
                                      return balanceType === value || 
                                             (balanceType === 'BankTerminal' && value === '1') ||
                                             (balanceType === 'Cash' && value === '2') ||
                                             (balanceType === 'Card' && value === '3') ||
                                             (balanceType === 'SettlementAccount' && value === '4');
                                    });
                                    return (
                                      <option key={value} value={value}>
                                        {label} {optionBalance && `(Доступно: ${optionBalance.amount.toLocaleString()}₽)`}
                                      </option>
                                    );
                                  })}
                                </select>
                                <div className="flex gap-2">
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max={availableAmount}
                                    value={source.amount}
                                    onChange={(e) => {
                                      const newSources = [...balanceSources];
                                      newSources[index].amount = Number(e.target.value) || 0;
                                      setBalanceSources(newSources);
                                    }}
                                    placeholder="Сумма"
                                    className="input flex-1"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setBalanceSources(balanceSources.filter((_, i) => i !== index));
                                    }}
                                    className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                                    title="Удалить счет"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                                {source.amount > availableAmount && (
                                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                    Превышает доступный баланс ({availableAmount.toLocaleString()}₽)
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Старый способ - один счет (для обратной совместимости) */}
                  {balanceSources.length === 0 && (
                    <div>
                      <label htmlFor="paymentType" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Способ оплаты (старый способ)
                      </label>
                      <select
                        id="paymentType"
                        name="paymentType"
                        className="input w-full"
                      >
                        <option value="">Выберите способ оплаты</option>
                        {Object.entries(paymentTypeLabels).filter(([key]) => !isNaN(Number(key))).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Описание
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      rows={3}
                      className="input w-full"
                      placeholder="Необязательное описание (например, 'Расчет за январь 2024')"
                    />
                  </div>

                  <div className="flex items-center">
                    <input
                      id="resetBalancesAfterPayment"
                      name="resetBalancesAfterPayment"
                      type="checkbox"
                      defaultChecked
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label htmlFor="resetBalancesAfterPayment" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                      Обнулить все балансы после выплаты зарплат
                    </label>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCalculateMonthModalOpen(false);
                        setCalculateMonthResult(null);
                        setBalanceSources([]);
                      }}
                      className="btn btn-secondary"
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      disabled={calculateMonthMutation.isPending}
                      className="btn btn-primary"
                    >
                      {calculateMonthMutation.isPending ? 'Расчет...' : 'Рассчитать месяц'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className={`p-4 rounded-lg ${
                    calculateMonthResult.totalWorkersPaid > 0 
                      ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                      : 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800'
                  }`}>
                    <h3 className="font-semibold text-lg mb-2">
                      {calculateMonthResult.totalWorkersPaid > 0 ? 'Расчет выполнен успешно' : 'Нет работников для выплаты'}
                    </h3>
                    <div className="space-y-1 text-sm">
                      <p>Выплачено работникам: <strong>{calculateMonthResult.totalWorkersPaid}</strong></p>
                      <p>Общая сумма выплат: <strong>{calculateMonthResult.totalAmountPaid.toLocaleString()}₽</strong></p>
                      {calculateMonthResult.balancesReset && (
                        <p className="text-green-600 dark:text-green-400">✓ Все балансы обнулены</p>
                      )}
                    </div>
                  </div>

                  {calculateMonthResult.payments.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2">Детали выплат:</h4>
                      <div className="max-h-64 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                          <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Работник</th>
                              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-400">Сумма</th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Счет</th>
                              <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400">Статус</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {calculateMonthResult.payments.map((payment, idx) => (
                              <tr key={idx}>
                                <td className="px-4 py-2 text-sm text-gray-900 dark:text-gray-100">
                                  {payment.username}{payment.name ? ` (${payment.name})` : ''}
                                </td>
                                <td className="px-4 py-2 text-sm text-right font-medium text-gray-900 dark:text-gray-100">
                                  {payment.amount.toLocaleString()}₽
                                </td>
                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                  {payment.paymentType ? paymentTypeLabels[payment.paymentType] || payment.paymentType : '-'}
                                </td>
                                <td className="px-4 py-2 text-sm text-center">
                                  {payment.success ? (
                                    <span className="text-green-600 dark:text-green-400">✓ Успешно</span>
                                  ) : (
                                    <span className="text-red-600 dark:text-red-400" title={payment.errorMessage}>
                                      ✗ Ошибка
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end pt-4">
                    <button
                      onClick={() => {
                        setIsCalculateMonthModalOpen(false);
                        setCalculateMonthResult(null);
                        setBalanceSources([]);
                      }}
                      className="btn btn-primary"
                    >
                      Закрыть
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
