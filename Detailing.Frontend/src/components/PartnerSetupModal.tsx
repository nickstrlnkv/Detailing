import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Users, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiService } from '../services/api';
import type { InitialPartnerItem, PartnerSetupStatus, SystemSettings } from '../types/api';

interface PartnerSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  allowSkip?: boolean;
}

export default function PartnerSetupModal({ isOpen, onClose, allowSkip = true }: PartnerSetupModalProps) {
  const queryClient = useQueryClient();
  const [partners, setPartners] = useState<InitialPartnerItem[]>([
    { sortOrder: 1, displayName: '', username: '', password: '', defaultSharePercent: 30 },
    { sortOrder: 2, displayName: '', username: '', password: '', defaultSharePercent: 30 },
    { sortOrder: 3, displayName: '', username: '', password: '', defaultSharePercent: 30 },
  ]);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<number, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: setupStatus } = useQuery<PartnerSetupStatus>({
    queryKey: ['partnerSetupStatus'],
    queryFn: () => apiService.getPartnerSetupStatus(),
    enabled: isOpen,
  });

  const { data: settings } = useQuery<SystemSettings>({
    queryKey: ['systemSettings'],
    queryFn: () => apiService.getSystemSettings(),
    enabled: isOpen,
  });

  useEffect(() => {
    if (setupStatus?.partners && setupStatus.partners.length === 3) {
      setPartners(
        setupStatus.partners.map((p, idx) => ({
          sortOrder: p.sortOrder || idx + 1,
          displayName: p.displayName.startsWith('Партнёр ') && !setupStatus.isConfigured ? '' : p.displayName,
          username: p.username || '',
          password: '',
          defaultSharePercent: p.defaultSharePercent ?? 30,
        }))
      );
    }
  }, [setupStatus]);

  useEffect(() => {
    if (!isOpen || !allowSkip) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, allowSkip, onClose]);

  const reservePercent = settings?.defaultReservePercent ?? 10;
  const partnersSum = partners.reduce((sum, p) => sum + (Number(p.defaultSharePercent) || 0), 0);
  const totalWithReserve = partnersSum + reservePercent;
  const isSumValid = Math.abs(totalWithReserve - 100) < 0.01;

  const setupMutation = useMutation({
    mutationFn: (items: InitialPartnerItem[]) => apiService.completeInitialPartnerSetup(items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partnerSetupStatus'] });
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['systemSettings'] });
      setErrorMsg(null);
      onClose();
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || err?.message || 'Ошибка при сохранении партнёров';
      setErrorMsg(msg);
    },
  });

  if (!isOpen) return null;

  const handleChange = (index: number, field: keyof InitialPartnerItem, value: string | number) => {
    setPartners((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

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
      const hasExistingUser = Boolean(setupStatus?.partners?.[i]?.userId);
      if (!hasExistingUser && (!p.password || p.password.length < 4)) {
        setErrorMsg(`Укажите пароль (от 4 символов) для партнёра ${p.displayName}`);
        return;
      }
    }

    if (!isSumValid) {
      setErrorMsg(
        `Сумма долей партнёров (${partnersSum}%) + кубышка (${reservePercent}%) должна быть равна 100%`
      );
      return;
    }

    setupMutation.mutate(partners);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-2 sm:p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[95vh] overflow-y-auto shadow-2xl">
        <div className="p-4 sm:p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-primary-100 dark:bg-primary-900/40 rounded-lg">
                <Users className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
                  Настройка партнёров (3 совладельца)
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                  Задайте имена, логины и пароли для входа и учёта долей прибыли
                </p>
              </div>
            </div>
            {allowSkip && (
              <button
                type="button"
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="h-6 w-6" />
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-3">
              {partners.map((partner, idx) => {
                const hasUser = Boolean(setupStatus?.partners?.[idx]?.userId);
                return (
                  <div
                    key={partner.sortOrder}
                    className="p-3 sm:p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-900/40 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        Партнёр №{idx + 1}
                      </span>
                      {hasUser && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          Аккаунт привязан
                        </span>
                      )}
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
                          onChange={(e) => handleChange(idx, 'displayName', e.target.value)}
                          placeholder={`Например: ${idx === 0 ? 'Миша' : idx === 1 ? 'Никита' : 'Данил'}`}
                          className="input w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Базовая доля (%) *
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
                            handleChange(idx, 'defaultSharePercent', parseFloat(e.target.value) || 0)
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
                          onChange={(e) => handleChange(idx, 'username', e.target.value)}
                          placeholder={`partner${idx + 1}`}
                          className="input w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                          {hasUser ? 'Новый пароль (если нужно сменить)' : 'Пароль *'}
                        </label>
                        <div className="relative">
                          <input
                            type={visiblePasswords[idx] ? 'text' : 'password'}
                            required={!hasUser}
                            minLength={hasUser ? undefined : 4}
                            value={partner.password}
                            onChange={(e) => handleChange(idx, 'password', e.target.value)}
                            placeholder={hasUser ? 'Оставьте пустым' : 'Минимум 4 символа'}
                            className="input w-full pr-10"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setVisiblePasswords((prev) => ({ ...prev, [idx]: !prev[idx] }))
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {visiblePasswords[idx] ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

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
                  Партнёры: <b>{partnersSum}%</b> + Кубышка: <b>{reservePercent}%</b>
                </span>
              </div>
              <span className="font-bold">Итого: {totalWithReserve}%</span>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
              {allowSkip && (
                <button type="button" onClick={onClose} className="btn btn-secondary w-full sm:w-auto">
                  Настроить позже
                </button>
              )}
              <button
                type="submit"
                disabled={setupMutation.isPending || !isSumValid}
                className="btn btn-primary w-full sm:w-auto"
              >
                {setupMutation.isPending ? 'Сохранение...' : 'Сохранить партнёров'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
