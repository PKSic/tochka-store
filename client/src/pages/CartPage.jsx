import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  KeyRound,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { InstructionModal } from '../components/InstructionModal';
import {
  CheckoutModal,
  DELIVERY_OPTIONS,
  PAYMENT_OPTIONS,
} from '../components/CheckoutModal';
import { formatPrice } from '../utils/format';

export function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, totalPrice, totalCount } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [initialPaymentMethod, setInitialPaymentMethod] = useState('card');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);
  const [orderMeta, setOrderMeta] = useState(null);
  const [instructionProduct, setInstructionProduct] = useState(null);

  const openOrderInstruction = async (entry) => {
    try {
      const prod = await api.getProductById(entry.product_id);
      setInstructionProduct(prod);
    } catch {
      setInstructionProduct({
        id: entry.product_id,
        title: entry.product_title,
        category_slug: 'builds',
        server_core: 'Paper',
        mc_versions: '1.21',
      });
    }
  };

  useEffect(() => {
    const payParam = searchParams.get('pay');
    if (payParam === 'sbp' && items.length > 0 && isAuthenticated) {
      setInitialPaymentMethod('sbp');
      setError('');
      setCheckoutOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('pay');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, items.length, isAuthenticated]);

  const handleCheckoutConfirm = async ({
    deliveryMethod,
    paymentMethod,
    minecraftNick,
    sbpRef,
  }) => {
    if (!isAuthenticated || items.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const order = await api.createOrder(
        items.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
        }))
      );
      clearCart();
      setCheckoutOpen(false);
      setOrderMeta({
        deliveryTitle:
          DELIVERY_OPTIONS.find((d) => d.id === deliveryMethod)?.title || deliveryMethod,
        paymentTitle:
          PAYMENT_OPTIONS.find((p) => p.id === paymentMethod)?.title || paymentMethod,
        minecraftNick,
        sbpRef,
      });
      setCreatedOrder(order);
      showToast(`Заказ #ТОЧКА-${order.id} успешно оформлен`);
    } catch (err) {
      setError(err.message || 'Не удалось оформить заказ');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="glass-panel rounded-2xl border-[var(--border-strong)] p-8 text-center sm:text-left">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--text-primary)] sm:mx-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="font-mono-tech mt-4 text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Заказ подтверждён
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)]">
            Заказ #ТОЧКА-{createdOrder.id}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Заказ сохранён в системе со статусом «Новый». Реальная оплата в рамках учебной
            практики не проводится.
          </p>

          {orderMeta && (
            <div className="mt-4 grid gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/60 p-3.5 text-left text-xs sm:grid-cols-2">
              <div>
                <span className="text-[var(--text-muted)]">Способ оплаты:</span>
                <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {orderMeta.paymentTitle}
                </div>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Получение:</span>
                <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {orderMeta.deliveryTitle}
                </div>
              </div>
              {orderMeta.sbpRef && (
                <div>
                  <span className="text-[var(--text-muted)]">Код СБП:</span>{' '}
                  <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                    #{orderMeta.sbpRef}
                  </span>
                </div>
              )}
              {orderMeta.minecraftNick && (
                <div className="sm:col-span-2">
                  <span className="text-[var(--text-muted)]">Ник для выдачи:</span>{' '}
                  <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                    {orderMeta.minecraftNick}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-4 text-left">
            <div className="mb-3 flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Покупатель: {createdOrder.username}</span>
              <span className="font-mono-tech">{createdOrder.email}</span>
            </div>
            <ul className="divide-y divide-[var(--border)]">
              {createdOrder.items.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="text-[var(--text-primary)]">
                    {entry.product_title}{' '}
                    <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                      × {entry.quantity}
                    </span>
                  </span>
                  <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                    {formatPrice(entry.price_at_purchase * entry.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3">
              <span className="text-sm font-semibold text-[var(--text-secondary)]">Итого</span>
              <span className="font-mono-tech text-lg font-bold text-[var(--text-primary)]">
                {formatPrice(createdOrder.total_price)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/orders"
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              Мои заказы
              <ArrowRight className="h-4 w-4" />
            </Link>
            {createdOrder.items?.[0] && (
              <button
                type="button"
                onClick={() => openOrderInstruction(createdOrder.items[0])}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--border-hover)] cursor-pointer"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Инструкция по установке
              </button>
            )}
            <Link
              to="/catalog"
              className="inline-flex items-center rounded-lg border border-[var(--border)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)]"
            >
              Вернуться в каталог
            </Link>
          </div>
          <InstructionModal
            isOpen={Boolean(instructionProduct)}
            onClose={() => setInstructionProduct(null)}
            product={instructionProduct}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div>
          <span className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Оформление
          </span>
          <h1 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Корзина ({totalCount})
          </h1>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearCart();
              showToast('Корзина очищена', 'info');
            }}
            className="glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-[border-color,color,transform] duration-150 hover:border-[var(--border-hover)] hover:text-[var(--danger)] active:scale-[0.97] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Очистить корзину
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="glass-panel mt-10 rounded-2xl p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--text-muted)]">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">Корзина пока пуста</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Выберите сборки, плагины, карты или ресурспаки в каталоге.
          </p>
          <Link
            to="/catalog"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            Перейти в каталог
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => (
              <div
                key={item.id}
                className="glass-card flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
              >
                <Link
                  to={`/product/${item.id}`}
                  className="aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-[var(--bg-elevated)] sm:w-40"
                >
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span>{item.category_name}</span>
                    <span>·</span>
                    <span className="font-mono-tech">{item.server_core}</span>
                    <span>·</span>
                    <span className="font-mono-tech">{item.mc_versions}</span>
                  </div>
                  <Link
                    to={`/product/${item.id}`}
                    className="mt-1 block text-base font-bold text-[var(--text-primary)] hover:underline"
                  >
                    {item.title}
                  </Link>
                  <div className="font-mono-tech mt-1 text-sm text-[var(--text-secondary)]">
                    {formatPrice(item.price)} за шт.
                  </div>
                  {item.keys_left !== null && item.keys_left !== undefined && (
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-mono-tech text-[var(--text-secondary)]">
                      <KeyRound className="h-3 w-3" aria-hidden="true" />
                      Осталось ключей: {item.keys_left}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:flex-nowrap sm:justify-end sm:gap-4">
                  <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      aria-label="Уменьшить количество"
                      className="flex h-7 w-7 items-center justify-center rounded text-[var(--text-secondary)] transition-[background-color,color,transform] duration-150 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.93] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono-tech w-8 text-center text-sm font-semibold text-[var(--text-primary)]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={item.keys_left !== null && item.keys_left !== undefined && item.quantity >= item.keys_left}
                      onClick={() => {
                        const res = updateQuantity(item.id, item.quantity + 1);
                        if (!res.ok && res.reason === 'limit') {
                          showToast(`Доступно только ${res.limit} ключей для «${item.title}»`, 'info');
                        }
                      }}
                      aria-label="Увеличить количество"
                      className="flex h-7 w-7 items-center justify-center rounded text-[var(--text-secondary)] transition-[background-color,color,transform] duration-150 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.93] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="font-mono-tech min-w-20 text-right text-base font-bold text-[var(--text-primary)] sm:min-w-24">
                    {formatPrice(item.price * item.quantity)}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Удалить товар из корзины"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4">
            <div className="glass-panel sticky top-24 rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Итого к оформлению
              </h2>

              <dl className="mt-4 space-y-2.5 border-b border-[var(--border)] pb-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Позиций в заказе</dt>
                  <dd className="font-mono-tech text-[var(--text-primary)]">{totalCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Способы оплаты</dt>
                  <dd className="text-[var(--text-primary)]">Карта / СБП / Долями</dd>
                </div>
              </dl>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[var(--text-secondary)]">Сумма</span>
                <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
                  {formatPrice(totalPrice)}
                </span>
              </div>

              {isAuthenticated ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-3 text-xs">
                    <div className="font-semibold text-[var(--text-primary)]">
                      Покупатель: {user.username}
                    </div>
                    <div className="font-mono-tech mt-0.5 text-[var(--text-muted)]">
                      {user.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setInitialPaymentMethod('card');
                      setError('');
                      setCheckoutOpen(true);
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3.5 text-sm font-bold text-[var(--accent-fg)] transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] cursor-pointer"
                  >
                    Оформить заказ
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <Lock className="h-4 w-4 text-[var(--text-secondary)]" />
                    Требуется вход в аккаунт
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    Войдите или зарегистрируйтесь, чтобы выбрать способ оплаты и оформить заказ.
                  </p>
                  <div className="flex gap-2 pt-1">
                    <Link
                      to="/login"
                      state={{ from: '/cart' }}
                      className="flex-1 rounded-lg bg-[var(--accent)] py-2 text-center text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                    >
                      Войти
                    </Link>
                    <Link
                      to="/register"
                      state={{ from: '/cart' }}
                      className="flex-1 rounded-lg border border-[var(--border)] py-2 text-center text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-hover)]"
                    >
                      Регистрация
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        user={user}
        totalPrice={totalPrice}
        submitting={submitting}
        error={error}
        initialPaymentMethod={initialPaymentMethod}
        onConfirm={handleCheckoutConfirm}
      />
    </div>
  );
}
