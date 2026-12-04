import { Plus, Trash2, User, Check, AlertCircle } from 'lucide-react';
import type {
  OrderServiceDetail,
  OrderServiceInput,
  Partner,
  Service,
  SystemSettings,
  User as UserType,
} from '../types/api';

export interface OrderServiceWorkerFormState {
  userId: number;
  commissionPercent: number;
  paymentType: 'Percent' | 'Fixed';
  fixedAmount: number;
}

export interface OrderServiceFormState {
  orderServiceId?: number;
  serviceId: number;
  useBasePrice: boolean;
  customPrice: string;
  isManualConsumables: boolean;
  consumablesPercent: string;
  consumablesCost: string;
  totalWorkerPercent: string;
  workerSplitMode: 'Equal' | 'Manual';
  workers: OrderServiceWorkerFormState[];
  p1Percent: string;
  p2Percent: string;
  p3Percent: string;
  reservePercent: string;
}

export function createDefaultServiceItem(
  services: Service[],
  settings?: SystemSettings,
  partners: Partner[] = [],
  serviceId = 0
): OrderServiceFormState {
  const svc = services.find((s) => s.id === serviceId);
  const defConsumables = svc?.defaultConsumablesPercent ?? settings?.defaultConsumablesPercent ?? 20;
  const defWorker = svc?.defaultWorkerPercent ?? settings?.defaultWorkerPercent ?? 35;

  const isCustomSplit =
    svc?.partnerSplitMode === 'Custom' &&
    svc.p1Percent != null &&
    svc.p2Percent != null &&
    svc.p3Percent != null &&
    svc.reservePercent != null;

  return {
    serviceId,
    useBasePrice: true,
    customPrice: svc ? String(svc.basePrice) : '',
    isManualConsumables: false,
    consumablesPercent: String(defConsumables),
    consumablesCost: svc ? String(Math.round((svc.basePrice * defConsumables) / 100 * 100) / 100) : '0',
    totalWorkerPercent: String(defWorker),
    workerSplitMode: 'Equal',
    workers: [],
    p1Percent: String(isCustomSplit ? svc!.p1Percent : partners[0]?.defaultSharePercent ?? 30),
    p2Percent: String(isCustomSplit ? svc!.p2Percent : partners[1]?.defaultSharePercent ?? 30),
    p3Percent: String(isCustomSplit ? svc!.p3Percent : partners[2]?.defaultSharePercent ?? 30),
    reservePercent: String(isCustomSplit ? svc!.reservePercent : settings?.defaultReservePercent ?? 10),
  };
}

export function mapOrderServiceDetailToFormItem(detail: OrderServiceDetail): OrderServiceFormState {
  return {
    orderServiceId: detail.id,
    serviceId: detail.serviceId,
    useBasePrice: false,
    customPrice: String(detail.customPrice),
    isManualConsumables: detail.isManualConsumables,
    consumablesPercent: String(detail.consumablesPercent),
    consumablesCost: String(detail.consumablesCost),
    totalWorkerPercent: String(detail.totalWorkerPercent),
    workerSplitMode: detail.workerSplitMode === 'Manual' ? 'Manual' : 'Equal',
    workers: (detail.workers || []).map((w) => ({
      userId: w.userId,
      commissionPercent: w.commissionPercent ?? 0,
      paymentType: w.paymentType === 'Fixed' ? 'Fixed' : 'Percent',
      fixedAmount: w.fixedAmount ?? 0,
    })),
    p1Percent: String(detail.p1Percent),
    p2Percent: String(detail.p2Percent),
    p3Percent: String(detail.p3Percent),
    reservePercent: String(detail.reservePercent),
  };
}

export function mapFormItemsToPayload(
  items: OrderServiceFormState[],
  services: Service[]
): OrderServiceInput[] {
  return items
    .filter((i) => i.serviceId > 0)
    .map((item) => {
      const svc = services.find((s) => s.id === item.serviceId);
      const price = item.useBasePrice ? svc?.basePrice : parseFloat(item.customPrice) || svc?.basePrice || 0;
      const totalWorkerPct = parseFloat(item.totalWorkerPercent) || 0;
      const count = item.workers.length;

      return {
        orderServiceId: item.orderServiceId,
        serviceId: item.serviceId,
        customPrice: price,
        isManualConsumables: item.isManualConsumables,
        consumablesPercent: parseFloat(item.consumablesPercent) || 0,
        consumablesCost: item.isManualConsumables ? parseFloat(item.consumablesCost) || 0 : undefined,
        totalWorkerPercent: totalWorkerPct,
        workerSplitMode: item.workerSplitMode,
        workers: item.workers.map((w) => ({
          userId: w.userId,
          paymentType: w.paymentType,
          commissionPercent:
            item.workerSplitMode === 'Equal' && count > 0 && w.paymentType === 'Percent'
              ? Math.round((totalWorkerPct / count) * 100) / 100
              : w.commissionPercent,
          fixedAmount: w.paymentType === 'Fixed' ? w.fixedAmount : undefined,
        })),
        p1Percent: parseFloat(item.p1Percent) || 0,
        p2Percent: parseFloat(item.p2Percent) || 0,
        p3Percent: parseFloat(item.p3Percent) || 0,
        reservePercent: parseFloat(item.reservePercent) || 0,
      };
    });
}

interface OrderServiceBuilderProps {
  items: OrderServiceFormState[];
  onChange: (items: OrderServiceFormState[]) => void;
  services: Service[];
  users: UserType[];
  partners: Partner[];
  settings?: SystemSettings;
  acquiringFeePercent?: number;
  overheadAmount?: number;
}

export default function OrderServiceBuilder({
  items,
  onChange,
  services,
  users,
  partners,
  settings,
  acquiringFeePercent = 0,
  overheadAmount = 0,
}: OrderServiceBuilderProps) {
  const p1Name = partners[0]?.displayName || 'Партнёр 1';
  const p2Name = partners[1]?.displayName || 'Партнёр 2';
  const p3Name = partners[2]?.displayName || 'Партнёр 3';

  const handleAdd = () => {
    onChange([...items, createDefaultServiceItem(services, settings, partners)]);
  };

  const handleRemove = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, patch: Partial<OrderServiceFormState>) => {
    onChange(items.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };

  const handleServiceSelect = (index: number, newServiceId: number) => {
    const svc = services.find((s) => s.id === newServiceId);
    const current = items[index];
    const next = createDefaultServiceItem(services, settings, partners, newServiceId);
    onChange(
      items.map((item, idx) =>
        idx === index
          ? {
              ...next,
              orderServiceId: current.orderServiceId,
              workers: current.workers,
              useBasePrice: true,
              customPrice: svc ? String(svc.basePrice) : '',
            }
          : item
      )
    );
  };

  const toggleWorker = (index: number, user: UserType) => {
    const item = items[index];
    const exists = item.workers.some((w) => w.userId === user.id);
    let updatedWorkers: OrderServiceWorkerFormState[];

    if (exists) {
      updatedWorkers = item.workers.filter((w) => w.userId !== user.id);
    } else {
      const totalPct = parseFloat(item.totalWorkerPercent) || 35;
      const nextCount = item.workers.length + 1;
      updatedWorkers = [
        ...item.workers,
        {
          userId: user.id,
          commissionPercent:
            item.workerSplitMode === 'Equal'
              ? Math.round((totalPct / nextCount) * 100) / 100
              : user.commissionPercent || Math.round((totalPct / nextCount) * 100) / 100,
          paymentType: 'Percent',
          fixedAmount: 0,
        },
      ];
    }

    if (item.workerSplitMode === 'Equal' && updatedWorkers.length > 0) {
      const totalPct = parseFloat(item.totalWorkerPercent) || 0;
      const evenPct = Math.round((totalPct / updatedWorkers.length) * 100) / 100;
      updatedWorkers = updatedWorkers.map((w) => ({
        ...w,
        commissionPercent: w.paymentType === 'Percent' ? evenPct : w.commissionPercent,
      }));
    }

    updateItem(index, { workers: updatedWorkers });
  };

  const applySplitPreset = (index: number, mode: 'equal30' | 'leader0' | 'leader1' | 'leader2') => {
    const reserve = String(settings?.defaultReservePercent ?? 10);
    if (mode === 'equal30') {
      updateItem(index, {
        p1Percent: String(partners[0]?.defaultSharePercent ?? 30),
        p2Percent: String(partners[1]?.defaultSharePercent ?? 30),
        p3Percent: String(partners[2]?.defaultSharePercent ?? 30),
        reservePercent: reserve,
      });
    } else {
      updateItem(index, {
        p1Percent: mode === 'leader0' ? '40' : '25',
        p2Percent: mode === 'leader1' ? '40' : '25',
        p3Percent: mode === 'leader2' ? '40' : '25',
        reservePercent: reserve,
      });
    }
  };

  // Live financial preview
  const preview = items.reduce(
    (acc, item) => {
      if (item.serviceId <= 0) return acc;
      const svc = services.find((s) => s.id === item.serviceId);
      const price = item.useBasePrice
        ? svc?.basePrice ?? 0
        : parseFloat(item.customPrice) || svc?.basePrice || 0;
      const consumables = item.isManualConsumables
        ? parseFloat(item.consumablesCost) || 0
        : Math.round(price * ((parseFloat(item.consumablesPercent) || 0) / 100) * 100) / 100;
      const acquiring = Math.round(price * (acquiringFeePercent / 100) * 100) / 100;
      const base = Math.max(0, price - consumables - acquiring);

      let workersPay = 0;
      if (item.workers.length > 0) {
        const allPercent = item.workers.every((w) => w.paymentType === 'Percent');
        if (item.workerSplitMode === 'Equal' && allPercent) {
          workersPay = Math.round(base * ((parseFloat(item.totalWorkerPercent) || 0) / 100) * 100) / 100;
        } else {
          workersPay = item.workers.reduce((wSum, w) => {
            if (w.paymentType === 'Fixed') return wSum + (w.fixedAmount || 0);
            return wSum + Math.round(base * ((w.commissionPercent || 0) / 100) * 100) / 100;
          }, 0);
        }
      }

      const distributable = Math.max(0, base - workersPay);
      const reserve = Math.round(distributable * ((parseFloat(item.reservePercent) || 0) / 100) * 100) / 100;
      const p1 = Math.round(distributable * ((parseFloat(item.p1Percent) || 0) / 100) * 100) / 100;
      const p2 = Math.round(distributable * ((parseFloat(item.p2Percent) || 0) / 100) * 100) / 100;
      const p3 = Math.round(distributable * ((parseFloat(item.p3Percent) || 0) / 100) * 100) / 100;

      return {
        revenue: acc.revenue + price,
        consumables: acc.consumables + consumables,
        acquiring: acc.acquiring + acquiring,
        workers: acc.workers + workersPay,
        reserve: acc.reserve + reserve,
        p1: acc.p1 + p1,
        p2: acc.p2 + p2,
        p3: acc.p3 + p3,
      };
    },
    { revenue: 0, consumables: 0, acquiring: 0, workers: 0, reserve: 0, p1: 0, p2: 0, p3: 0 }
  );

  const totalOrderCheck = preview.revenue + overheadAmount;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100">
          Услуги, мастера и расчёт
        </h3>
        <button
          type="button"
          onClick={handleAdd}
          className="px-3 py-2 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-300 dark:border-primary-700 rounded-lg hover:bg-primary-100 transition-colors flex items-center text-sm font-medium"
        >
          <Plus className="h-4 w-4 mr-1" />
          Добавить услугу
        </button>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-6 text-sm text-gray-500 dark:text-gray-400 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
          Нажмите «Добавить услугу», чтобы выбрать работы, расходники и мастеров
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => {
            const svc = services.find((s) => s.id === item.serviceId);
            const price = item.useBasePrice
              ? svc?.basePrice ?? 0
              : parseFloat(item.customPrice) || svc?.basePrice || 0;
            const consumablesCost = item.isManualConsumables
              ? parseFloat(item.consumablesCost) || 0
              : Math.round(price * ((parseFloat(item.consumablesPercent) || 0) / 100) * 100) / 100;

            const shareSum =
              (parseFloat(item.p1Percent) || 0) +
              (parseFloat(item.p2Percent) || 0) +
              (parseFloat(item.p3Percent) || 0) +
              (parseFloat(item.reservePercent) || 0);
            const isShareValid = Math.abs(shareSum - 100) < 0.01;

            const manualWorkersPctSum = item.workers
              .filter((w) => w.paymentType === 'Percent')
              .reduce((sum, w) => sum + (w.commissionPercent || 0), 0);

            return (
              <div
                key={index}
                className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700 rounded-xl space-y-3"
              >
                {/* Row 1: Service + Price + Delete */}
                <div className="flex items-start gap-2">
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">Услуга</label>
                      <select
                        value={item.serviceId}
                        onChange={(e) => handleServiceSelect(index, parseInt(e.target.value))}
                        className="input w-full text-sm"
                        required
                      >
                        <option value={0}>Выберите услугу...</option>
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} (₽{s.basePrice.toLocaleString()})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs text-gray-500">Цена (₽)</label>
                        <label className="flex items-center text-xs text-gray-500 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.useBasePrice}
                            onChange={(e) => updateItem(index, { useBasePrice: e.target.checked })}
                            className="mr-1"
                          />
                          прайс
                        </label>
                      </div>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        disabled={item.useBasePrice}
                        value={item.useBasePrice ? price : item.customPrice}
                        onChange={(e) => updateItem(index, { customPrice: e.target.value })}
                        className="input w-full text-sm font-semibold disabled:opacity-70"
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    className="mt-5 p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                    title="Удалить услугу"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Row 2: Consumables */}
                <div className="p-2.5 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Расходники на услугу: <span className="text-red-600">₽{consumablesCost.toLocaleString()}</span>
                    </span>
                    <div className="flex rounded-md overflow-hidden border border-gray-300 dark:border-gray-600 text-xs">
                      <button
                        type="button"
                        onClick={() => updateItem(index, { isManualConsumables: false })}
                        className={`px-2.5 py-1 ${
                          !item.isManualConsumables
                            ? 'bg-primary-600 text-white'
                            : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        В %
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(index, {
                            isManualConsumables: true,
                            consumablesCost: String(consumablesCost),
                          })
                        }
                        className={`px-2.5 py-1 ${
                          item.isManualConsumables
                            ? 'bg-primary-600 text-white'
                            : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        Вручную (₽)
                      </button>
                    </div>
                  </div>
                  {!item.isManualConsumables ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        max="100"
                        value={item.consumablesPercent}
                        onChange={(e) => updateItem(index, { consumablesPercent: e.target.value })}
                        className="input w-24 text-sm"
                      />
                      <span className="text-xs text-gray-500">% от цены услуги</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        value={item.consumablesCost}
                        onChange={(e) => updateItem(index, { consumablesCost: e.target.value })}
                        className="input w-32 text-sm"
                      />
                      <span className="text-xs text-gray-500">₽ вручную</span>
                    </div>
                  )}
                </div>

                {/* Row 3: Workers on this service */}
                <div className="p-2.5 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Мастера на услуге ({item.workers.length})
                    </span>
                    <div className="flex rounded-md overflow-hidden border border-gray-300 dark:border-gray-600 text-xs">
                      <button
                        type="button"
                        onClick={() => updateItem(index, { workerSplitMode: 'Equal' })}
                        className={`px-2.5 py-1 ${
                          item.workerSplitMode === 'Equal'
                            ? 'bg-primary-600 text-white'
                            : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        Поровну
                      </button>
                      <button
                        type="button"
                        onClick={() => updateItem(index, { workerSplitMode: 'Manual' })}
                        className={`px-2.5 py-1 ${
                          item.workerSplitMode === 'Manual'
                            ? 'bg-primary-600 text-white'
                            : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        Вручную (20/15%)
                      </button>
                    </div>
                  </div>

                  {/* Select worker pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {users.map((u) => {
                      const selected = item.workers.some((w) => w.userId === u.id);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => toggleWorker(index, u)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 transition-colors ${
                            selected
                              ? 'bg-primary-50 border-primary-500 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                              : 'bg-gray-50 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          <User className="h-3 w-3" />
                          <span>{u.name || u.username}</span>
                          {selected && <Check className="h-3 w-3" />}
                        </button>
                      );
                    })}
                  </div>

                  {item.workers.length > 0 && item.workerSplitMode === 'Equal' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <label className="text-xs text-gray-600 dark:text-gray-400">Общий % на услугу:</label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        max="100"
                        value={item.totalWorkerPercent}
                        onChange={(e) => updateItem(index, { totalWorkerPercent: e.target.value })}
                        className="input w-20 text-sm"
                      />
                      <span className="text-xs text-gray-500">
                        % → каждому по{' '}
                        <b>
                          {(Math.round(((parseFloat(item.totalWorkerPercent) || 0) / item.workers.length) * 100) / 100)}%
                        </b>
                      </span>
                    </div>
                  )}

                  {item.workers.length > 0 && item.workerSplitMode === 'Manual' && (
                    <div className="space-y-2 pt-1">
                      {item.workers.map((w) => {
                        const u = users.find((usr) => usr.id === w.userId);
                        return (
                          <div key={w.userId} className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-medium text-gray-800 dark:text-gray-200 min-w-[100px]">
                              {u?.name || u?.username}:
                            </span>
                            <select
                              value={w.paymentType}
                              onChange={(e) => {
                                const updated = item.workers.map((wk) =>
                                  wk.userId === w.userId
                                    ? { ...wk, paymentType: e.target.value as 'Percent' | 'Fixed' }
                                    : wk
                                );
                                updateItem(index, { workers: updated });
                              }}
                              className="input text-xs py-1 px-2"
                            >
                              <option value="Percent">%</option>
                              <option value="Fixed">Фикс ₽</option>
                            </select>
                            {w.paymentType === 'Percent' ? (
                              <input
                                type="number"
                                inputMode="decimal"
                                step="0.1"
                                min="0"
                                max="100"
                                value={w.commissionPercent}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  const updated = item.workers.map((wk) =>
                                    wk.userId === w.userId ? { ...wk, commissionPercent: val } : wk
                                  );
                                  updateItem(index, { workers: updated });
                                }}
                                className="input w-20 text-xs py-1"
                              />
                            ) : (
                              <input
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min="0"
                                value={w.fixedAmount}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  const updated = item.workers.map((wk) =>
                                    wk.userId === w.userId ? { ...wk, fixedAmount: val } : wk
                                  );
                                  updateItem(index, { workers: updated });
                                }}
                                className="input w-24 text-xs py-1"
                              />
                            )}
                          </div>
                        );
                      })}
                      <div className="text-xs text-gray-500">
                        Суммарно мастерам (в %): <b>{manualWorkersPctSum}%</b>
                      </div>
                    </div>
                  )}
                </div>

                {/* Row 4: Partner + Reserve split */}
                <div className="p-2.5 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Деление остатка прибыли (4 графы)
                    </span>
                    {!isShareValid && (
                      <span className="text-xs text-red-600 flex items-center gap-1 font-medium">
                        <AlertCircle className="h-3.5 w-3.5" /> Сумма {shareSum}% ≠ 100%
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => applySplitPreset(index, 'equal30')}
                      className="text-xs px-2 py-1 rounded bg-gray-100 dark:bg-gray-700 hover:bg-primary-100 text-gray-800 dark:text-gray-200"
                    >
                      Поровну (30/30/30+10)
                    </button>
                    {[p1Name, p2Name, p3Name].map((pName, pIdx) => (
                      <button
                        key={pIdx}
                        type="button"
                        onClick={() => applySplitPreset(index, `leader${pIdx}` as 'leader0' | 'leader1' | 'leader2')}
                        className="text-xs px-2 py-1 rounded bg-purple-50 dark:bg-purple-900/30 hover:bg-purple-100 text-purple-700 dark:text-purple-300"
                      >
                        40% → {pName} (25/25)
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[11px] text-gray-500 truncate">{p1Name} %</label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        max="100"
                        value={item.p1Percent}
                        onChange={(e) => updateItem(index, { p1Percent: e.target.value })}
                        className="input w-full text-xs py-1"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-500 truncate">{p2Name} %</label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        max="100"
                        value={item.p2Percent}
                        onChange={(e) => updateItem(index, { p2Percent: e.target.value })}
                        className="input w-full text-xs py-1"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-500 truncate">{p3Name} %</label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        max="100"
                        value={item.p3Percent}
                        onChange={(e) => updateItem(index, { p3Percent: e.target.value })}
                        className="input w-full text-xs py-1"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-500">Кубышка %</label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        max="100"
                        value={item.reservePercent}
                        onChange={(e) => updateItem(index, { reservePercent: e.target.value })}
                        className="input w-full text-xs py-1"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Preview */}
      {items.some((i) => i.serviceId > 0) && (
        <div className="p-3 sm:p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
          <h4 className="text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300 mb-2">
            Предварительный расчёт заказа
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs sm:text-sm">
            <div>
              <span className="text-gray-500 dark:text-gray-400 block text-xs">Чек клиента</span>
              <span className="font-bold text-gray-900 dark:text-gray-100">₽{totalOrderCheck.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400 block text-xs">Расходники</span>
              <span className="font-bold text-red-600">₽{preview.consumables.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400 block text-xs">ЗП мастеров</span>
              <span className="font-bold text-orange-600">₽{preview.workers.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400 block text-xs">Кубышка</span>
              <span className="font-bold text-purple-600">₽{preview.reserve.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400 block text-xs truncate">{p1Name}</span>
              <span className="font-bold text-green-600">₽{preview.p1.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400 block text-xs truncate">{p2Name}</span>
              <span className="font-bold text-green-600">₽{preview.p2.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400 block text-xs truncate">{p3Name}</span>
              <span className="font-bold text-green-600">₽{preview.p3.toLocaleString()}</span>
            </div>
            {preview.acquiring > 0 && (
              <div>
                <span className="text-gray-500 dark:text-gray-400 block text-xs">Эквайринг</span>
                <span className="font-bold text-gray-700 dark:text-gray-300">₽{preview.acquiring.toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
