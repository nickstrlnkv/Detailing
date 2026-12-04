import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Percent,
  Users,
} from 'lucide-react';
import { apiService } from '../services/api';
import { useAuthStore } from '../store/authStore';
import type { AppSetupStatus, InitialPartnerItem } from '../types/api';

interface InitialSetupScreenProps {
  initialStatus?: AppSetupStatus;
}

export default function InitialSetupScreen({ initialStatus }: InitialSetupScreenProps) {
  const queryClient = useQueryClient();
  const { login } = useAuthStore();

  const [activationKey, setActivationKey] = useState('');
  const [defaultConsumablesPercent, setDefaultConsumablesPercent] = useState(
    String(initialStatus?.defaultConsumablesPercent ?? 20)
  );
  const [defaultWorkerPercent, setDefaultWorkerPercent] = useState(
    String(initialStatus?.defaultWorkerPercent ?? 35)
  );
  const [defaultReservePercent, setDefaultReservePercent] = useState(
    String(initialStatus?.defaultReservePercent ?? 10)
  );

  const [partners, setPartners] = useState<InitialPartnerItem[]>([
    { sortOrder: 1, displayName: '', username: '', password: '', defaultSharePercent: 30 },
    { sortOrder: 2, displayName: '', username: '', password: '', defaultSharePercent: 30 },
    { sortOrder: 3, displayName: '', username: '', password: '', defaultSharePercent: 30 },
  ]);

  const [visiblePasswords, setVisiblePasswords] = useState<Record<number, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const reservePct = parseFloat(defaultReservePercent) || 0;
  const partnersSum = partners.reduce((sum, p) => sum + (Number(p.defaultSharePercent) || 0), 0);
  const totalWithReserve = partnersSum + reservePct;
  const isSumValid = Math.abs(totalWithReserve - 100) < 0.01;

  const completeMutation = useMutation({
    mutationFn: () =>
      apiService.completeAppSetup({
        activationKey: activationKey.trim(),
        defaultConsumablesPercent: parseFloat(defaultConsumablesPercent) || 0,
        defaultWorkerPercent: parseFloat(defaultWorkerPercent) || 0,
        defaultReservePercent: reservePct,
        partners,
      }),
    onSuccess: (authData) => {
      login(authData);
      queryClient.invalidateQueries({ queryKey: ['appSetupStatus'] });
      queryClient.invalidateQueries({ queryKey: ['partnerSetupStatus'] });
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      queryClient.invalidateQueries({ queryKey: ['systemSettings'] });
    },
    onError: (err: any) => {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Ошибка при первоначальной настройке');
    },
  });

  const handlePartnerChange = (index: number, field: keyof InitialPartnerItem, value: string | number) => {
    setPartners((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!activationKey.trim()) {
      setErrorMsg('Введите ключ активации программы');
      return;
    }

    for (let i = 0; i < 3; i++) {
      const p = partners[i];
      if (!p.displayName.trim()) {
        setErrorMsg(`Укажите имя для партнёра №${i + 1}`);
        return;
      }
      if (!p.username.trim()) {
        setErrorMsg(`Укажите логин для партнёра ${p.displayName}`);
        return;
      }
      if (!p.password || p.password.length < 4) {
        setErrorMsg(`Укажите пароль (минимум 4 символа) для партнёра ${p.displayName}`);
        return;
      }
    }

    if (!isSumValid) {
      setErrorMsg(
        `Сумма долей партнёров (${partnersSum}%) и кубышки (${reservePct}%) должна быть равна 100%`
      );
      return;
    }

    completeMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 py-6 px-3 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-4 sm:p-8 space-y-6">
          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-100 dark:bg-primary-900/40 rounded-full mb-3">
              <Car className="w-7 h-7 text-primary-600 dark:text-primary-400" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">
              Первоначальная настройка программы
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Активируйте систему, задайте базовые проценты и создайте аккаунты трёх партнёров
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Step 1: Activation Key */}
            <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-900/20 space-y-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  1. Ключ активации программы
                </h2>
              </div>
              <input
                type="text"
                required
                value={activationKey}
                onChange={(e) => setActivationKey(e.target.value)}
                placeholder="Введите лицензионный ключ активации"
                className="input w-full font-mono text-sm"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Вводится один раз при первом запуске системы
              </p>
            </div>

            {/* Step 2: Default Percents */}
            <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30 space-y-3">
              <div className="flex items-center gap-2">
                <Percent className="h-5 w-5 text-primary-600" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  2. Базовые проценты (можно менять позже в программе)
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Материалы по умолч. (%)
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
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    ЗП мастера по умолч. (%)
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
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Кубышка / непредвид. (%)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="0"
                    max="100"
                    value={defaultReservePercent}
                    onChange={(e) => setDefaultReservePercent(e.target.value)}
                    className="input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Step 3: 3 Partners */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  3. Три партнёра (совладельцы)
                </h2>
              </div>

              {partners.map((partner, idx) => (
                <div
                  key={partner.sortOrder}
                  className="p-3 sm:p-4 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900/30 space-y-3"
                >
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    Партнёр №{idx + 1}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Имя *
                      </label>
                      <input
                        type="text"
                        required
                        value={partner.displayName}
                        onChange={(e) => handlePartnerChange(idx, 'displayName', e.target.value)}
                        placeholder={`Например: ${idx === 0 ? 'Миша' : idx === 1 ? 'Никита' : 'Данил'}`}
                        className="input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Доля прибыли (%) *
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        max="100"
                        required
                        value={partner.defaultSharePercent}
                        onChange={(e) =>
                          handlePartnerChange(idx, 'defaultSharePercent', parseFloat(e.target.value) || 0)
                        }
                        className="input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Логин для входа *
                      </label>
                      <input
                        type="text"
                        required
                        value={partner.username}
                        onChange={(e) => handlePartnerChange(idx, 'username', e.target.value)}
                        placeholder={`partner${idx + 1}`}
                        className="input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Пароль *
                      </label>
                      <div className="relative">
                        <input
                          type={visiblePasswords[idx] ? 'text' : 'password'}
                          required
                          minLength={4}
                          value={partner.password}
                          onChange={(e) => handlePartnerChange(idx, 'password', e.target.value)}
                          placeholder="Минимум 4 символа"
                          className="input w-full pr-10"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setVisiblePasswords((prev) => ({ ...prev, [idx]: !prev[idx] }))
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          {visiblePasswords[idx] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <div
                className={`p-3 rounded-lg border text-sm flex items-center justify-between ${
                  isSumValid
                    ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-300'
                    : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Партнёры: <b>{partnersSum}%</b> + Кубышка: <b>{reservePct}%</b>
                  </span>
                </div>
                <span className="font-bold">Итого: {totalWithReserve}%</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={completeMutation.isPending || !isSumValid}
              className="w-full btn btn-primary py-3 text-base"
            >
              {completeMutation.isPending ? 'Активация и сохранение...' : 'Активировать и начать работу'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
