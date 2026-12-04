import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Edit2,
  GraduationCap,
  Coins,
  PiggyBank,
  Plus,
  Receipt,
  Settings2,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { apiService } from '../services/api';
import {
  PaymentType,
  type FundAccount,
  type FundTransaction,
  type Partner,
  type PartnerPersonalExpense,
  type SystemSettings,
  type TrainingIncome,
} from '../types/api';

const paymentOptions = [
  { value: PaymentType.Cash, label: 'Наличные' },
  { value: PaymentType.BankTerminal, label: 'Банковский терминал' },
  { value: PaymentType.Card, label: 'Карта' },
  { value: PaymentType.SettlementAccount, label: 'Расчётный счёт' },
];

const paymentLabelMap: Record<string, string> = {
  Cash: 'Наличные',
  BankTerminal: 'Терминал',
  Card: 'Карта',
  SettlementAccount: 'Расчётный счёт',
};

const trainingTargetLabels: Record<string, string> = {
  Rent: 'На аренду',
  Utilities: 'На коммуналку',
  Consumables: 'На расходники',
};

const fundCategoryLabels: Record<string, string> = {
  Reserve: 'Отчисление с заказа',
  Consumables: 'Расходники',
  Rent: 'Аренда',
  Utilities: 'Коммуналка',
  ReserveExpense: 'Непредвиденный расход',
  Training: 'Обучение',
  PersonalReimbursement: 'Возврат личных трат',
};

interface ExpensesV2SectionsProps {
  dateFrom?: string;
  dateTo?: string;
}

export default function ExpensesV2Sections({ dateFrom, dateTo }: ExpensesV2SectionsProps) {
  const queryClient = useQueryClient();

  // Modals state
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    defaultConsumablesPercent: '20',
    defaultWorkerPercent: '35',
    defaultReservePercent: '10',
  });

  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [partnerEditForm, setPartnerEditForm] = useState({ displayName: '', defaultSharePercent: '30' });

  const [payoutPartner, setPayoutPartner] = useState<Partner | null>(null);
  const [payoutForm, setPayoutForm] = useState({
    amount: '',
    paymentType: String(PaymentType.Cash),
    description: '',
  });

  const [spendModal, setSpendModal] = useState<{
    fundCode: 'Reserve' | 'ConsumablesAndRent';
    title: string;
    defaultCategory: string;
  } | null>(null);
  const [spendForm, setSpendForm] = useState({
    amount: '',
    category: 'ReserveExpense',
    paymentType: String(PaymentType.Cash),
    deductRealAccount: true,
    description: '',
  });

  const [isTrainingModalOpen, setIsTrainingModalOpen] = useState(false);
  const [trainingForm, setTrainingForm] = useState({
    amount: '',
    paymentType: String(PaymentType.SettlementAccount),
    targetCategory: 'Rent',
    description: '',
    trainingDate: format(new Date(), 'yyyy-MM-dd'),
  });

  const [isPersonalExpenseModalOpen, setIsPersonalExpenseModalOpen] = useState(false);
  const [personalExpenseForm, setPersonalExpenseForm] = useState({
    partnerId: '',
    amount: '',
    description: '',
    expenseDate: format(new Date(), 'yyyy-MM-dd'),
  });

  const [reimbursingExpense, setReimbursingExpense] = useState<PartnerPersonalExpense | null>(null);
  const [reimbursePaymentType, setReimbursePaymentType] = useState(String(PaymentType.Cash));

  // Queries
  const { data: settings } = useQuery<SystemSettings>({
    queryKey: ['systemSettings'],
    queryFn: () => apiService.getSystemSettings(),
  });

  const { data: partners = [] } = useQuery<Partner[]>({
    queryKey: ['partners'],
    queryFn: () => apiService.getPartners(),
  });

  const { data: funds = [] } = useQuery<FundAccount[]>({
    queryKey: ['funds'],
    queryFn: () => apiService.getFunds(),
  });

  const { data: fundTransactions = [] } = useQuery<FundTransaction[]>({
    queryKey: ['fundTransactions', dateFrom, dateTo],
    queryFn: () => apiService.getFundTransactions(undefined, dateFrom || undefined, dateTo || undefined),
  });

  const { data: trainings = [] } = useQuery<TrainingIncome[]>({
    queryKey: ['trainings', dateFrom, dateTo],
    queryFn: () => apiService.getTrainings(dateFrom || undefined, dateTo || undefined),
  });

  const { data: personalExpenses = [] } = useQuery<PartnerPersonalExpense[]>({
    queryKey: ['personalExpenses'],
    queryFn: () => apiService.getPersonalExpenses(),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['systemSettings'] });
    queryClient.invalidateQueries({ queryKey: ['partners'] });
    queryClient.invalidateQueries({ queryKey: ['funds'] });
    queryClient.invalidateQueries({ queryKey: ['fundTransactions'] });
    queryClient.invalidateQueries({ queryKey: ['trainings'] });
    queryClient.invalidateQueries({ queryKey: ['personalExpenses'] });
    queryClient.invalidateQueries({ queryKey: ['balances'] });
    queryClient.invalidateQueries({ queryKey: ['balanceTransactions'] });
  };

  const updateSettingsMutation = useMutation({
    mutationFn: (data: { defaultConsumablesPercent: number; defaultWorkerPercent: number; defaultReservePercent: number }) =>
      apiService.updateSystemSettings(data),
    onSuccess: () => {
      invalidateAll();
      setIsSettingsModalOpen(false);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Ошибка сохранения настроек'),
  });

  const updatePartnerMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: { displayName: string; defaultSharePercent: number } }) =>
      apiService.updatePartner(id, data),
    onSuccess: () => {
      invalidateAll();
      setEditingPartner(null);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Ошибка обновления партнёра'),
  });

  const payoutPartnerMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: { amount: number; paymentType: number; description?: string } }) =>
      apiService.payoutPartner(id, data),
    onSuccess: () => {
      invalidateAll();
      setPayoutPartner(null);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Ошибка выплаты партнёру'),
  });

  const spendFundMutation = useMutation({
    mutationFn: (data: { fundCode: string; amount: number; category: string; paymentType?: number; description?: string }) =>
      apiService.spendFromFund(data),
    onSuccess: () => {
      invalidateAll();
      setSpendModal(null);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Ошибка списания из фонда'),
  });

  const createTrainingMutation = useMutation({
    mutationFn: (data: { amount: number; paymentType: number; targetCategory: string; description?: string; trainingDate?: string }) =>
      apiService.createTraining(data),
    onSuccess: () => {
      invalidateAll();
      setIsTrainingModalOpen(false);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Ошибка добавления обучения'),
  });

  const deleteTrainingMutation = useMutation({
    mutationFn: (id: number) => apiService.deleteTraining(id),
    onSuccess: () => invalidateAll(),
  });

  const addPersonalExpenseMutation = useMutation({
    mutationFn: (data: { partnerId: number; amount: number; description?: string; expenseDate?: string }) =>
      apiService.addPersonalExpense(data),
    onSuccess: () => {
      invalidateAll();
      setIsPersonalExpenseModalOpen(false);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Ошибка добавления личной траты'),
  });

  const reimburseMutation = useMutation({
    mutationFn: ({ id, paymentType }: { id: number; paymentType: number }) =>
      apiService.reimbursePersonalExpense(id, { paymentType }),
    onSuccess: () => {
      invalidateAll();
      setReimbursingExpense(null);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Ошибка возмещения'),
  });

  const reserveFund = funds.find((f) => f.code === 'Reserve');
  const consumablesFund = funds.find((f) => f.code === 'ConsumablesAndRent');

  return (
    <div className="space-y-6">
      {/* Global Financial Settings ("with pencils") */}
      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-primary-600" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Базовые коэффициенты расчёта
            </h2>
          </div>
          <button
            onClick={() => {
              setSettingsForm({
                defaultConsumablesPercent: String(settings?.defaultConsumablesPercent ?? 20),
                defaultWorkerPercent: String(settings?.defaultWorkerPercent ?? 35),
                defaultReservePercent: String(settings?.defaultReservePercent ?? 10),
              });
              setIsSettingsModalOpen(true);
            }}
            className="btn btn-secondary btn-sm flex items-center gap-1"
          >
            <Edit2 className="h-3.5 w-3.5" />
            Изменить %
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 flex items-center justify-between">
            <span className="text-sm text-gray-700 dark:text-gray-300">Материалы (по умолч.):</span>
            <span className="text-lg font-bold text-amber-700 dark:text-amber-300">
              {settings?.defaultConsumablesPercent ?? 20}%
            </span>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 flex items-center justify-between">
            <span className="text-sm text-gray-700 dark:text-gray-300">ЗП мастера (по умолч.):</span>
            <span className="text-lg font-bold text-blue-700 dark:text-blue-300">
              {settings?.defaultWorkerPercent ?? 35}%
            </span>
          </div>
          <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 flex items-center justify-between">
            <span className="text-sm text-gray-700 dark:text-gray-300">Кубышка (непредвид.):</span>
            <span className="text-lg font-bold text-purple-700 dark:text-purple-300">
              {settings?.defaultReservePercent ?? 10}%
            </span>
          </div>
        </div>
      </div>

      {/* Profit Distribution: 3 Partners + Reserve Fund ("Кубышка") */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Распределение прибыли (4 графы)
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5 mb-4">
          Накопления троих совладельцев и неприкосновенный запас («Кубышка»)
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {partners.map((partner) => (
            <div
              key={partner.id}
              className="card border-l-4 border-emerald-500 flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-emerald-600" />
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {partner.displayName}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setEditingPartner(partner);
                      setPartnerEditForm({
                        displayName: partner.displayName,
                        defaultSharePercent: String(partner.defaultSharePercent),
                      });
                    }}
                    className="text-gray-400 hover:text-primary-600 p-1"
                    title="Изменить имя и долю"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Базовая доля: <b>{partner.defaultSharePercent}%</b>
                </div>
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">
                  ₽{partner.balance.toLocaleString()}
                </div>
                {partner.personalDebtBalance > 0 && (
                  <div className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                    К возврату (личные траты): <b>₽{partner.personalDebtBalance.toLocaleString()}</b>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setPayoutPartner(partner);
                  setPayoutForm({
                    amount: partner.balance > 0 ? String(partner.balance) : '',
                    paymentType: String(PaymentType.Cash),
                    description: '',
                  });
                }}
                disabled={partner.balance <= 0}
                className="btn btn-secondary btn-sm w-full disabled:opacity-50"
              >
                Выплатить прибыль
              </button>
            </div>
          ))}

          {/* 4th card: Reserve Fund ("Кубышка") */}
          <div className="card border-l-4 border-purple-500 flex flex-col justify-between space-y-3 bg-gradient-to-br from-purple-50 to-white dark:from-purple-900/20 dark:to-gray-800">
            <div>
              <div className="flex items-center gap-2">
                <PiggyBank className="h-5 w-5 text-purple-600" />
                <span className="font-semibold text-gray-900 dark:text-gray-100">Кубышка</span>
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Непредвиденные расходы ({settings?.defaultReservePercent ?? 10}%)
              </div>
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-2">
                ₽{(reserveFund?.balance ?? 0).toLocaleString()}
              </div>
            </div>

            <button
              onClick={() => {
                setSpendForm({
                  amount: '',
                  category: 'ReserveExpense',
                  paymentType: String(PaymentType.Cash),
                  deductRealAccount: true,
                  description: '',
                });
                setSpendModal({
                  fundCode: 'Reserve',
                  title: 'Списать из Кубышки',
                  defaultCategory: 'ReserveExpense',
                });
              }}
              className="btn btn-secondary btn-sm w-full"
            >
              Списать расход
            </button>
          </div>
        </div>
      </div>

      {/* Consumables & Rent Fund + Training + Personal Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Фонд расходников, аренды и коммуналки */}
        <div className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-amber-600" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Фонд расходников и аренды
                </h3>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Пополняется удержаниями с заказов и поступлениями с обучения
              </p>
            </div>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              ₽{(consumablesFund?.balance ?? 0).toLocaleString()}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setSpendForm({
                  amount: '',
                  category: 'Consumables',
                  paymentType: String(PaymentType.Cash),
                  deductRealAccount: true,
                  description: '',
                });
                setSpendModal({
                  fundCode: 'ConsumablesAndRent',
                  title: 'Списать на расходники / химию',
                  defaultCategory: 'Consumables',
                });
              }}
              className="btn btn-secondary btn-sm"
            >
              Закупка материалов
            </button>
            <button
              onClick={() => {
                setSpendForm({
                  amount: '',
                  category: 'Rent',
                  paymentType: String(PaymentType.SettlementAccount),
                  deductRealAccount: true,
                  description: '',
                });
                setSpendModal({
                  fundCode: 'ConsumablesAndRent',
                  title: 'Оплатить аренду',
                  defaultCategory: 'Rent',
                });
              }}
              className="btn btn-secondary btn-sm"
            >
              Оплатить аренду
            </button>
            <button
              onClick={() => {
                setSpendForm({
                  amount: '',
                  category: 'Utilities',
                  paymentType: String(PaymentType.SettlementAccount),
                  deductRealAccount: true,
                  description: '',
                });
                setSpendModal({
                  fundCode: 'ConsumablesAndRent',
                  title: 'Оплатить коммуналку',
                  defaultCategory: 'Utilities',
                });
              }}
              className="btn btn-secondary btn-sm"
            >
              Коммуналка
            </button>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
            <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">Последние операции по фондам</h4>
            {fundTransactions.length === 0 ? (
              <p className="text-xs text-gray-400">Операций пока нет</p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {fundTransactions.slice(0, 12).map((ft) => (
                  <div
                    key={ft.id}
                    className="flex items-center justify-between text-xs p-2 rounded bg-gray-50 dark:bg-gray-900/40"
                  >
                    <div className="pr-2">
                      <div className="font-medium text-gray-800 dark:text-gray-200">
                        {ft.description || fundCategoryLabels[ft.category] || ft.category}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {ft.fundCode === 'Reserve' ? 'Кубышка' : 'Фонд расходников'} •{' '}
                        {ft.createdAt ? format(new Date(ft.createdAt), 'dd.MM.yyyy', { locale: ru }) : ''}
                      </div>
                    </div>
                    <span className={`font-bold whitespace-nowrap ${ft.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {ft.amount >= 0 ? '+' : ''}₽{Math.abs(ft.amount).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Обучение (на расчётку → аренда/коммуналка/расходники, НЕ в доход) */}
        <div className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-indigo-600" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Обучение (не в прибыль)
                </h3>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Поступления на расчётку сразу идут на аренду, коммуналку или расходники
              </p>
            </div>
            <button
              onClick={() => {
                setTrainingForm({
                  amount: '',
                  paymentType: String(PaymentType.SettlementAccount),
                  targetCategory: 'Rent',
                  description: '',
                  trainingDate: format(new Date(), 'yyyy-MM-dd'),
                });
                setIsTrainingModalOpen(true);
              }}
              className="btn btn-primary btn-sm flex items-center gap-1"
            >
              <Plus className="h-4 w-4" /> Добавить
            </button>
          </div>

          {trainings.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">Записей об обучении пока нет</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {trainings.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700 text-xs sm:text-sm"
                >
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-gray-100">
                      ₽{t.amount.toLocaleString()}{' '}
                      <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                        {trainingTargetLabels[t.targetCategory] || t.targetCategory}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {paymentLabelMap[t.paymentType] || t.paymentType} •{' '}
                      {format(new Date(t.trainingDate), 'dd.MM.yyyy', { locale: ru })}
                      {t.description ? ` • ${t.description}` : ''}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (window.confirm('Удалить запись об обучении и откатить сумму?')) {
                        deleteTrainingMutation.mutate(t.id);
                      }
                    }}
                    className="text-red-500 hover:text-red-700 p-1.5"
                    title="Удалить"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Personal Expenses of Partners (п. 6) */}
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-orange-600" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Личные траты партнёров (к возврату с расходников)
              </h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Записывайте покупки за свой счёт, чтобы потом вычесть и забрать из фонда расходников
            </p>
          </div>
          <button
            onClick={() => {
              setPersonalExpenseForm({
                partnerId: partners[0] ? String(partners[0].id) : '',
                amount: '',
                description: '',
                expenseDate: format(new Date(), 'yyyy-MM-dd'),
              });
              setIsPersonalExpenseModalOpen(true);
            }}
            className="btn btn-primary btn-sm flex items-center gap-1"
          >
            <Plus className="h-4 w-4" /> Внести трату
          </button>
        </div>

        {personalExpenses.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">Личных трат пока не зафиксировано</p>
        ) : (
          <div className="space-y-2">
            {personalExpenses.map((exp) => (
              <div
                key={exp.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700 text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-gray-400" />
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {exp.partnerName} — ₽{exp.amount.toLocaleString()}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        exp.isReimbursed
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                      }`}
                    >
                      {exp.isReimbursed ? 'Возмещено' : 'Ожидает возврата'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {format(new Date(exp.expenseDate), 'dd.MM.yyyy', { locale: ru })}
                    {exp.description ? ` • ${exp.description}` : ''}
                  </div>
                </div>

                {!exp.isReimbursed && (
                  <button
                    onClick={() => {
                      setReimbursingExpense(exp);
                      setReimbursePaymentType(String(PaymentType.Cash));
                    }}
                    className="btn btn-secondary btn-sm w-full sm:w-auto"
                  >
                    Забрать с расходников
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: System Settings */}
      {isSettingsModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Коэффициенты по умолчанию</h3>
              <button onClick={() => setIsSettingsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateSettingsMutation.mutate({
                  defaultConsumablesPercent: parseFloat(settingsForm.defaultConsumablesPercent) || 0,
                  defaultWorkerPercent: parseFloat(settingsForm.defaultWorkerPercent) || 0,
                  defaultReservePercent: parseFloat(settingsForm.defaultReservePercent) || 0,
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Материалы (%)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="100"
                  value={settingsForm.defaultConsumablesPercent}
                  onChange={(e) => setSettingsForm({ ...settingsForm, defaultConsumablesPercent: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">ЗП мастера по умолчанию (%)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="100"
                  value={settingsForm.defaultWorkerPercent}
                  onChange={(e) => setSettingsForm({ ...settingsForm, defaultWorkerPercent: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Кубышка (%)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="100"
                  value={settingsForm.defaultReservePercent}
                  onChange={(e) => setSettingsForm({ ...settingsForm, defaultReservePercent: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setIsSettingsModalOpen(false)} className="btn btn-secondary">
                  Отмена
                </button>
                <button type="submit" disabled={updateSettingsMutation.isPending} className="btn btn-primary">
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Partner */}
      {editingPartner && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Редактировать партнёра</h3>
              <button onClick={() => setEditingPartner(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updatePartnerMutation.mutate({
                  id: editingPartner.id,
                  data: {
                    displayName: partnerEditForm.displayName,
                    defaultSharePercent: parseFloat(partnerEditForm.defaultSharePercent) || 0,
                  },
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Имя партнёра</label>
                <input
                  type="text"
                  required
                  value={partnerEditForm.displayName}
                  onChange={(e) => setPartnerEditForm({ ...partnerEditForm, displayName: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Базовая доля (%)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="100"
                  required
                  value={partnerEditForm.defaultSharePercent}
                  onChange={(e) => setPartnerEditForm({ ...partnerEditForm, defaultSharePercent: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setEditingPartner(null)} className="btn btn-secondary">
                  Отмена
                </button>
                <button type="submit" disabled={updatePartnerMutation.isPending} className="btn btn-primary">
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Partner Payout */}
      {payoutPartner && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                Выплата: {payoutPartner.displayName}
              </h3>
              <button onClick={() => setPayoutPartner(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                payoutPartnerMutation.mutate({
                  id: payoutPartner.id,
                  data: {
                    amount: parseFloat(payoutForm.amount) || 0,
                    paymentType: Number(payoutForm.paymentType),
                    description: payoutForm.description || undefined,
                  },
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-sm font-medium mb-1">
                  Сумма (доступно ₽{payoutPartner.balance.toLocaleString()})
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  max={payoutPartner.balance}
                  required
                  value={payoutForm.amount}
                  onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">С какого счёта выплатить</label>
                <select
                  value={payoutForm.paymentType}
                  onChange={(e) => setPayoutForm({ ...payoutForm, paymentType: e.target.value })}
                  className="input w-full"
                >
                  {paymentOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Комментарий</label>
                <input
                  type="text"
                  value={payoutForm.description}
                  onChange={(e) => setPayoutForm({ ...payoutForm, description: e.target.value })}
                  className="input w-full"
                  placeholder="Выплата дивидендов"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setPayoutPartner(null)} className="btn btn-secondary">
                  Отмена
                </button>
                <button type="submit" disabled={payoutPartnerMutation.isPending} className="btn btn-primary">
                  Выплатить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Spend from Fund */}
      {spendModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">{spendModal.title}</h3>
              <button onClick={() => setSpendModal(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                spendFundMutation.mutate({
                  fundCode: spendModal.fundCode,
                  amount: parseFloat(spendForm.amount) || 0,
                  category: spendForm.category,
                  paymentType: spendForm.deductRealAccount ? Number(spendForm.paymentType) : undefined,
                  description: spendForm.description || undefined,
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Сумма (₽)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  required
                  value={spendForm.amount}
                  onChange={(e) => setSpendForm({ ...spendForm, amount: e.target.value })}
                  className="input w-full"
                />
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={spendForm.deductRealAccount}
                  onChange={(e) => setSpendForm({ ...spendForm, deductRealAccount: e.target.checked })}
                />
                <span>Также списать с реального счёта кассы</span>
              </label>
              {spendForm.deductRealAccount && (
                <div>
                  <label className="block text-sm font-medium mb-1">Счёт списания</label>
                  <select
                    value={spendForm.paymentType}
                    onChange={(e) => setSpendForm({ ...spendForm, paymentType: e.target.value })}
                    className="input w-full"
                  >
                    {paymentOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">На что потрачено</label>
                <input
                  type="text"
                  required
                  value={spendForm.description}
                  onChange={(e) => setSpendForm({ ...spendForm, description: e.target.value })}
                  className="input w-full"
                  placeholder="Например: Покупка пылесоса / Аренда за декабрь"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setSpendModal(null)} className="btn btn-secondary">
                  Отмена
                </button>
                <button type="submit" disabled={spendFundMutation.isPending} className="btn btn-primary">
                  Списать
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Training Income */}
      {isTrainingModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Поступление за обучение</h3>
              <button onClick={() => setIsTrainingModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createTrainingMutation.mutate({
                  amount: parseFloat(trainingForm.amount) || 0,
                  paymentType: Number(trainingForm.paymentType),
                  targetCategory: trainingForm.targetCategory,
                  description: trainingForm.description || undefined,
                  trainingDate: trainingForm.trainingDate,
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Сумма (₽)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  required
                  value={trainingForm.amount}
                  onChange={(e) => setTrainingForm({ ...trainingForm, amount: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Куда пришли деньги</label>
                <select
                  value={trainingForm.paymentType}
                  onChange={(e) => setTrainingForm({ ...trainingForm, paymentType: e.target.value })}
                  className="input w-full"
                >
                  {paymentOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Куда направить</label>
                <select
                  value={trainingForm.targetCategory}
                  onChange={(e) => setTrainingForm({ ...trainingForm, targetCategory: e.target.value })}
                  className="input w-full"
                >
                  <option value="Rent">На аренду</option>
                  <option value="Utilities">На коммуналку</option>
                  <option value="Consumables">На расходники</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Дата</label>
                <input
                  type="date"
                  required
                  value={trainingForm.trainingDate}
                  onChange={(e) => setTrainingForm({ ...trainingForm, trainingDate: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Комментарий</label>
                <input
                  type="text"
                  value={trainingForm.description}
                  onChange={(e) => setTrainingForm({ ...trainingForm, description: e.target.value })}
                  className="input w-full"
                  placeholder="Например: Обучение полировке"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setIsTrainingModalOpen(false)} className="btn btn-secondary">
                  Отмена
                </button>
                <button type="submit" disabled={createTrainingMutation.isPending} className="btn btn-primary">
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Personal Expense */}
      {isPersonalExpenseModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Личная трата партнёра</h3>
              <button onClick={() => setIsPersonalExpenseModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addPersonalExpenseMutation.mutate({
                  partnerId: Number(personalExpenseForm.partnerId),
                  amount: parseFloat(personalExpenseForm.amount) || 0,
                  description: personalExpenseForm.description || undefined,
                  expenseDate: personalExpenseForm.expenseDate,
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Кто потратил</label>
                <select
                  required
                  value={personalExpenseForm.partnerId}
                  onChange={(e) => setPersonalExpenseForm({ ...personalExpenseForm, partnerId: e.target.value })}
                  className="input w-full"
                >
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Сумма (₽)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  required
                  value={personalExpenseForm.amount}
                  onChange={(e) => setPersonalExpenseForm({ ...personalExpenseForm, amount: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Дата</label>
                <input
                  type="date"
                  required
                  value={personalExpenseForm.expenseDate}
                  onChange={(e) => setPersonalExpenseForm({ ...personalExpenseForm, expenseDate: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">На что потрачено</label>
                <input
                  type="text"
                  required
                  value={personalExpenseForm.description}
                  onChange={(e) => setPersonalExpenseForm({ ...personalExpenseForm, description: e.target.value })}
                  className="input w-full"
                  placeholder="Например: Пасты и круги из своего кармана"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setIsPersonalExpenseModalOpen(false)} className="btn btn-secondary">
                  Отмена
                </button>
                <button type="submit" disabled={addPersonalExpenseMutation.isPending} className="btn btn-primary">
                  Записать
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reimburse Personal Expense */}
      {reimbursingExpense && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Возместить с расходников</h3>
              <button onClick={() => setReimbursingExpense(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Вернуть <b>₽{reimbursingExpense.amount.toLocaleString()}</b> партнёру{' '}
                <b>{reimbursingExpense.partnerName}</b> из фонда расходников.
              </p>
              <div>
                <label className="block text-sm font-medium mb-1">С какого реального счёта забрать деньги</label>
                <select
                  value={reimbursePaymentType}
                  onChange={(e) => setReimbursePaymentType(e.target.value)}
                  className="input w-full"
                >
                  {paymentOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setReimbursingExpense(null)} className="btn btn-secondary">
                  Отмена
                </button>
                <button
                  type="button"
                  disabled={reimburseMutation.isPending}
                  onClick={() =>
                    reimburseMutation.mutate({
                      id: reimbursingExpense.id,
                      paymentType: Number(reimbursePaymentType),
                    })
                  }
                  className="btn btn-primary"
                >
                  Подтвердить возврат
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
