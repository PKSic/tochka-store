import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Layers,
  Loader2,
  PackageCheck,
  QrCode,
  RefreshCw,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { SbpQrCode } from './SbpQrCode';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../utils/format';

export const DELIVERY_OPTIONS = [
  {
    id: 'instant',
    title: 'Мгновенная выдача в личном кабинете',
    subtitle: 'Архив .zip / .jar сразу после подтверждения · Бесплатно',
    icon: Download,
  },
  {
    id: 'configured',
    title: 'Выдача с инструкцией и конфигом',
    subtitle: 'Стартовый конфиг под выбранное ядро · Бесплатно',
    icon: PackageCheck,
  },
];

export const PAYMENT_OPTIONS = [
  {
    id: 'card',
    title: 'Банковской картой онлайн (МИР, Visa, Mastercard)',
    icon: CreditCard,
  },
  {
    id: 'sbp',
    title: 'СБП (Система Быстрых Платежей)',
    icon: Zap,
  },
  {
    id: 'dolyame',
    title: 'Долями (4 платежа по 25%)',
    icon: Layers,
  },
];

function generateSbpRef() {
  return `SBP-${Math.floor(100000 + Math.random() * 900000)}`;
}

function formatCountdown(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CheckoutModal({
  isOpen,
  onClose,
  user,
  totalPrice,
  submitting,
  error,
  initialPaymentMethod = 'card',
  onConfirm,
}) {
  const { showToast } = useToast();
  const [step, setStep] = useState('form');
  const [verifyPhase, setVerifyPhase] = useState(0);
  const [deliveryMethod, setDeliveryMethod] = useState('instant');
  const [paymentMethod, setPaymentMethod] = useState(initialPaymentMethod);
  const [minecraftNick, setMinecraftNick] = useState('');
  const [sbpRef, setSbpRef] = useState(generateSbpRef);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const verifyTimersRef = useRef([]);

  const clearVerifyTimers = () => {
    verifyTimersRef.current.forEach((id) => window.clearTimeout(id));
    verifyTimersRef.current = [];
  };

  useEffect(() => {
    if (isOpen) {
      clearVerifyTimers();
      setStep('form');
      setVerifyPhase(0);
      setPaymentMethod(initialPaymentMethod || 'card');
      setSecondsLeft(300);
    }
    return () => clearVerifyTimers();
  }, [isOpen, initialPaymentMethod]);

  const isLocked = submitting || step === 'verifying';

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isLocked) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLocked, onClose]);

  useEffect(() => {
    if (!isOpen || step !== 'sbp_qr' || secondsLeft <= 0) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, step, secondsLeft]);

  if (!isOpen) return null;

  const startVerification = (payload) => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      onConfirm(payload);
      return;
    }
    clearVerifyTimers();
    setVerifyPhase(0);
    setStep('verifying');
    verifyTimersRef.current.push(
      window.setTimeout(() => setVerifyPhase(1), 450),
      window.setTimeout(() => {
        setVerifyPhase(2);
        onConfirm(payload);
      }, 900)
    );
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (paymentMethod === 'sbp') {
      setSbpRef(generateSbpRef());
      setSecondsLeft(300);
      setStep('sbp_qr');
      return;
    }
    startVerification({
      deliveryMethod,
      paymentMethod,
      minecraftNick: minecraftNick.trim(),
    });
  };

  const handleRefreshQr = () => {
    setSbpRef(generateSbpRef());
    setSecondsLeft(300);
    showToast('QR-код СБП обновлён', 'info');
  };

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(sbpRef);
      showToast('Код платежа скопирован');
    } catch {
      showToast(`Код платежа: ${sbpRef}`, 'info');
    }
  };

  const installmentAmount = totalPrice / 4;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Оформление заказа"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLocked) onClose();
      }}
    >
      <div className="glass-panel modal-entrance overscroll-contain max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-2xl border-[var(--border-strong)] p-4 sm:p-7">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-3">
            {step === 'sbp_qr' && (
              <button
                type="button"
                disabled={isLocked}
                onClick={() => setStep('form')}
                aria-label="Назад к способу оплаты"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl">
              {step === 'sbp_qr'
                ? 'Оплата по СБП'
                : step === 'verifying'
                ? 'Проверка платежа'
                : 'Оформление заказа'}
            </h2>
          </div>

          <button
            type="button"
            disabled={isLocked}
            onClick={onClose}
            aria-label="Закрыть окно оформления"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'verifying' ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="relative flex h-20 w-20 items-center justify-center">
              <span
                className="absolute inset-0 animate-ping rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] opacity-45"
                aria-hidden="true"
              />
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                {verifyPhase === 0 ? (
                  <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                ) : verifyPhase === 1 ? (
                  <ShieldCheck className="h-7 w-7 animate-pulse" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                )}
              </span>
            </div>

            <h3 className="font-display mt-6 text-lg font-bold text-[var(--text-primary)]">
              {verifyPhase === 0
                ? 'Проверка платежа...'
                : verifyPhase === 1
                ? 'Подтверждение операции...'
                : 'Оплата подтверждена'}
            </h3>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
              {paymentMethod === 'sbp'
                ? `Проверяем перевод по СБП (#${sbpRef}) на сумму ${formatPrice(totalPrice)}`
                : `Проверяем транзакцию (${
                    PAYMENT_OPTIONS.find((opt) => opt.id === paymentMethod)?.title || paymentMethod
                  }) на сумму ${formatPrice(totalPrice)}`}
            </p>

            <div className="mt-6 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500 ease-out"
                style={{ width: verifyPhase === 0 ? '42%' : verifyPhase === 1 ? '84%' : '100%' }}
              />
            </div>

            {error && (
              <div className="mt-5 w-full max-w-sm rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-2 text-xs text-[var(--danger)]">
                {error}
              </div>
            )}
          </div>
        ) : step === 'form' ? (
          <form onSubmit={handleFormSubmit} className="mt-5 space-y-6">
            <div className="border-b border-[var(--border)] pb-5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                1. Контактные данные
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Покупатель
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={user?.username || ''}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)]/60 px-3 py-2 text-sm text-[var(--text-primary)] opacity-85 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Электронная почта
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={user?.email || ''}
                    className="font-mono-tech w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)]/60 px-3 py-2 text-sm text-[var(--text-primary)] opacity-85 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="checkout-mc-nick"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Ник в Minecraft / комментарий к выдаче (необязательно)
                  </label>
                  <input
                    id="checkout-mc-nick"
                    type="text"
                    value={minecraftNick}
                    onChange={(e) => setMinecraftNick(e.target.value)}
                    placeholder="Например: xVAGULIKx"
                    className="ui-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="border-b border-[var(--border)] pb-5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                2. Способ получения
              </h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {DELIVERY_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = deliveryMethod === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border)] bg-[var(--bg-canvas)]/50 hover:border-[var(--border-hover)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="deliveryMethod"
                        value={opt.id}
                        checked={active}
                        onChange={() => setDeliveryMethod(opt.id)}
                        className="sr-only"
                      />
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[var(--text-primary)]">
                          {opt.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-[var(--text-secondary)]">
                          {opt.subtitle}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="border-b border-[var(--border)] pb-5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                3. Способ оплаты
              </h3>
              <div className="mt-3 space-y-2.5">
                {PAYMENT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border)] bg-[var(--bg-canvas)]/50 hover:border-[var(--border-hover)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={opt.id}
                        checked={active}
                        onChange={() => setPaymentMethod(opt.id)}
                        className="sr-only"
                      />
                      <span className="flex items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
                          {opt.title}
                        </span>
                      </span>
                      {opt.id === 'dolyame' && (
                        <span className="font-mono-tech shrink-0 text-xs text-[var(--text-secondary)]">
                          4 × {formatPrice(installmentAmount)}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-2 text-xs text-[var(--danger)]">
                {error}
              </div>
            )}

            <p className="text-xs text-[var(--text-muted)]">
              Демонстрационное оформление: реальное списание средств не производится, заказ
              сохраняется в системе.
            </p>

            <div className="flex flex-col items-start justify-between gap-4 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center">
              <div>
                <span className="block text-xs text-[var(--text-secondary)]">Итого к оплате:</span>
                <strong className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
                  {formatPrice(totalPrice)}
                </strong>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 sm:w-auto cursor-pointer"
              >
                {paymentMethod === 'sbp' ? (
                  <>
                    <span>Перейти к QR-оплате СБП</span>
                    <QrCode className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <span>{submitting ? 'Подтверждение...' : 'Подтвердить и оплатить'}</span>
                    <Check className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/60 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
                {secondsLeft > 0 ? 'Ожидание оплаты по СБП' : 'Срок действия QR-кода истёк'}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tech inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <Clock className="h-3.5 w-3.5" />
                  {formatCountdown(secondsLeft)}
                </span>
                {secondsLeft === 0 && (
                  <button
                    type="button"
                    onClick={handleRefreshQr}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Обновить QR
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col items-center text-center">
              <SbpQrCode />
              <p className="mt-3 text-xs text-[var(--text-secondary)]">
                Наведите камеру телефона или отсканируйте QR-код в приложении банка
              </p>
              <div className="font-mono-tech mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                <span>Т-Банк</span>
                <span>·</span>
                <span>Сбер</span>
                <span>·</span>
                <span>Альфа</span>
                <span>·</span>
                <span>ВТБ</span>
                <span>·</span>
                <span>Все банки РФ</span>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-4 text-xs">
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[var(--text-muted)]">Получатель</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  Точка · Minecraft Store
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border)] py-1.5">
                <span className="text-[var(--text-muted)]">Код платежа</span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="font-mono-tech inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)] hover:underline cursor-pointer"
                >
                  #{sbpRef}
                  <Copy className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                </button>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border)] py-1.5">
                <span className="text-[var(--text-muted)]">Сумма к оплате</span>
                <span className="font-mono-tech text-sm font-bold text-[var(--text-primary)]">
                  {formatPrice(totalPrice)}
                </span>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-2 text-xs text-[var(--danger)]">
                {error}
              </div>
            )}

            <p className="text-center text-[11px] text-[var(--text-muted)]">
              Демонстрационный СБП-шлюз: реальное списание средств не производится.
            </p>

            <div className="flex flex-col gap-2.5 border-t border-[var(--border)] pt-4 sm:flex-row sm:justify-between">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setStep('form')}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Назад к оплате
              </button>

              <button
                type="button"
                disabled={isLocked || secondsLeft === 0}
                onClick={() =>
                  startVerification({
                    deliveryMethod,
                    paymentMethod: 'sbp',
                    minecraftNick: minecraftNick.trim(),
                    sbpRef,
                  })
                }
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
              >
                <span>{isLocked ? 'Проверка платежа...' : 'Я оплатил по СБП'}</span>
                <Check className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
