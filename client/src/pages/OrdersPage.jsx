import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Package,
  Star,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { InstructionModal } from '../components/InstructionModal';
import { OrderCardSkeleton } from '../components/Skeletons';
import { formatDate, formatPrice, ORDER_STATUS_META } from '../utils/format';
import { addProductReview, getOrderProductReview } from '../utils/reviews';

export function OrdersPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewStage, setReviewStage] = useState('idle');
  const [reviewVersion, setReviewVersion] = useState(0);
  const [instructionProduct, setInstructionProduct] = useState(null);
  const reviewTimersRef = useRef([]);
  const listRef = useRef(null);
  useScrollReveal(listRef, orders.length);

  const clearReviewTimers = () => {
    reviewTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    reviewTimersRef.current = [];
  };

  useEffect(() => () => clearReviewTimers(), []);

  useEffect(() => {
    let active = true;
    api
      .getMyOrders()
      .then((list) => {
        if (active) setOrders(list);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedOrder && !reviewTarget && !instructionProduct) return undefined;
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (instructionProduct) {
        setInstructionProduct(null);
      } else if (reviewTarget) {
        if (reviewStage === 'idle') {
          clearReviewTimers();
          setReviewTarget(null);
        }
      } else {
        setSelectedOrder(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedOrder, reviewTarget, reviewStage, instructionProduct]);

  const openInstruction = async (item) => {
    try {
      const prod = await api.getProductById(item.product_id);
      setInstructionProduct(prod);
    } catch {
      setInstructionProduct({
        id: item.product_id,
        title: item.product_title,
        category_slug: 'builds',
        server_core: 'Paper',
        mc_versions: '1.21',
      });
    }
  };

  const openReviewModal = (orderId, item) => {
    clearReviewTimers();
    setReviewStage('idle');
    setReviewTarget({
      orderId,
      productId: item.product_id,
      productTitle: item.product_title,
    });
    setReviewRating(5);
    setReviewText('');
    setReviewError('');
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!reviewTarget || reviewStage !== 'idle') return;
    const trimmed = reviewText.trim();
    if (trimmed.length < 8) {
      setReviewError('Напишите хотя бы 8 символов в отзыве');
      return;
    }
    const targetTitle = reviewTarget.productTitle;
    addProductReview(reviewTarget.productId, {
      author: user?.username || 'Покупатель',
      rating: reviewRating,
      text: trimmed,
      orderId: reviewTarget.orderId,
    });
    setReviewVersion((v) => v + 1);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      showToast(`Отзыв на «${targetTitle}» опубликован`);
      setReviewTarget(null);
      return;
    }

    clearReviewTimers();
    setReviewStage('submitting');
    reviewTimersRef.current.push(
      window.setTimeout(() => {
        setReviewStage('sent');
      }, 380),
      window.setTimeout(() => {
        setReviewTarget(null);
        setReviewStage('idle');
        showToast(`Отзыв на «${targetTitle}» опубликован`);
      }, 1130)
    );
  };

  const renderStatusBadge = (status) => {
    const meta = ORDER_STATUS_META[status] || {
      label: status,
      dotClass: 'bg-[var(--text-muted)]',
      badgeClass: 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
    };
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
        {meta.label}
      </span>
    );
  };

  return (
    <div ref={listRef} className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[var(--border)] pb-6">
        <span className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          История покупок
        </span>
        <h1 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          Мои заказы
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Нажмите на заказ, чтобы открыть детали и оставить отзыв о купленных товарах.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((n) => (
            <OrderCardSkeleton key={n} />
          ))}
        </div>
      ) : error ? (
        <p role="alert" className="glass-panel mt-8 rounded-xl p-5 text-sm">
          Не удалось загрузить заказы. Попробуйте обновить страницу.
        </p>
      ) : orders.length === 0 ? (
        <div className="glass-panel mt-10 rounded-xl p-12 text-center">
          <Package className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
          <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
            У вас пока нет заказов
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Добавьте товары в корзину и оформите демонстрационный заказ.
          </p>
          <Link
            to="/catalog"
            className="mt-5 inline-flex rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Перейти в каталог
          </Link>
        </div>
      ) : (
        <div data-reveal className="mt-8 space-y-4" data-review-version={reviewVersion}>
          {orders.map((order) => (
            <div
              key={order.id}
              data-reveal-item
              role="button"
              tabIndex={0}
              onClick={() => setSelectedOrder(order)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedOrder(order);
                }
              }}
              className="glass-card cursor-pointer rounded-2xl p-5 text-left transition-colors hover:border-[var(--border-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-base font-bold text-[var(--text-primary)]">
                    Заказ #ТОЧКА-{order.id}
                  </span>
                  <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                    {formatDate(order.created_at)}
                  </span>
                </div>
                {renderStatusBadge(order.status)}
              </div>

              <ul className="divide-y divide-[var(--border)] py-2">
                {(order.items || []).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0 text-[var(--text-primary)]">
                      {item.product_title}{' '}
                      <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                        × {item.quantity}
                      </span>
                    </span>
                    <span className="font-mono-tech shrink-0 text-[var(--text-secondary)]">
                      {formatPrice(item.price_at_purchase * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--text-secondary)]">Итоговая сумма:</span>
                  <span className="font-mono-tech text-lg font-bold text-[var(--text-primary)]">
                    {formatPrice(order.total_price)}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                  Открыть заказ и оставить отзыв
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedOrder && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Детали заказа #ТОЧКА-${selectedOrder.id}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          <div className="glass-panel modal-entrance max-h-[90svh] w-full max-w-xl overflow-y-auto rounded-2xl border-[var(--border-strong)] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Детали заказа
                </p>
                <h2 className="font-display mt-0.5 text-lg font-bold text-[var(--text-primary)] sm:text-xl">
                  Заказ #ТОЧКА-{selectedOrder.id}
                </h2>
                <p className="font-mono-tech mt-1 text-xs text-[var(--text-muted)]">
                  {formatDate(selectedOrder.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Закрыть детали заказа"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="text-xs text-[var(--text-secondary)]">Статус заказа</span>
              {renderStatusBadge(selectedOrder.status)}
            </div>

            <ul className="mt-4 space-y-3" data-review-version={reviewVersion}>
              {(selectedOrder.items || []).map((item) => {
                const existingReview = getOrderProductReview(item.product_id, selectedOrder.id);
                return (
                  <li
                    key={item.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/55 p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <Link
                          to={`/product/${item.product_id}`}
                          onClick={() => setSelectedOrder(null)}
                          className="break-words [overflow-wrap:anywhere] text-sm font-bold text-[var(--text-primary)] hover:underline"
                        >
                          {item.product_title}
                        </Link>
                        <div className="font-mono-tech mt-1 text-xs text-[var(--text-secondary)]">
                          {item.quantity} × {formatPrice(item.price_at_purchase)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <button
                          type="button"
                          onClick={() => openInstruction(item)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          Инструкция
                        </button>
                        {existingReview ? (
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Отзыв оставлен ({existingReview.rating}/5)
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openReviewModal(selectedOrder.id, item)}
                            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
                          >
                            Оставить отзыв
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
              <span className="text-sm font-semibold text-[var(--text-secondary)]">Итого</span>
              <span className="font-mono-tech text-xl font-bold text-[var(--text-primary)]">
                {formatPrice(selectedOrder.total_price)}
              </span>
            </div>
          </div>
        </div>
      )}

      {reviewTarget && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Оставить отзыв"
          onClick={(e) => {
            if (e.target === e.currentTarget && reviewStage === 'idle') setReviewTarget(null);
          }}
        >
          <div className="glass-panel modal-entrance w-full max-w-lg rounded-2xl border-[var(--border-strong)] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div className="min-w-0">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Заказ #ТОЧКА-{reviewTarget.orderId}
                </p>
                <h2 className="font-display mt-0.5 text-lg font-bold text-[var(--text-primary)]">
                  {reviewStage === 'submitting'
                    ? 'Публикация отзыва'
                    : reviewStage === 'sent'
                    ? 'Отзыв опубликован!'
                    : 'Оставить отзыв'}
                </h2>
                <p className="mt-1 break-words [overflow-wrap:anywhere] text-xs text-[var(--text-secondary)]">
                  {reviewTarget.productTitle}
                </p>
              </div>
              <button
                type="button"
                disabled={reviewStage !== 'idle'}
                onClick={() => setReviewTarget(null)}
                aria-label="Закрыть окно отзыва"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {reviewStage !== 'idle' ? (
              <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
                <div className="relative flex h-20 w-20 items-center justify-center">
                  <span
                    className={`absolute inset-0 rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] opacity-45 ${
                      reviewStage === 'submitting' ? 'animate-ping' : 'scale-105 opacity-25 transition-all duration-300'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                    {reviewStage === 'submitting' ? (
                      <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-8 w-8 cart-feedback" aria-hidden="true" />
                    )}
                  </span>
                </div>

                <h3 className="font-display mt-5 text-base font-bold text-[var(--text-primary)] sm:text-lg">
                  {reviewStage === 'submitting' ? 'Публикация отзыва...' : 'Отзыв опубликован!'}
                </h3>
                <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
                  {reviewStage === 'submitting'
                    ? `Сохраняем оценку для «${reviewTarget.productTitle}»`
                    : `Спасибо! Ваш отзыв уже отображается в карточке «${reviewTarget.productTitle}»`}
                </p>

                {reviewStage === 'sent' && (
                  <div className="mt-4 flex items-center gap-1 text-[var(--text-primary)] modal-entrance" aria-label={`Оценка ${reviewRating} из 5`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-4 w-4 ${star <= reviewRating ? 'fill-current' : 'opacity-25'}`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                )}

                <div className="mt-6 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500 ease-out"
                    style={{ width: reviewStage === 'submitting' ? '55%' : '100%' }}
                  />
                </div>
              </div>
            ) : (
            <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
              <div>
                <span className="mb-2 block text-xs font-semibold text-[var(--text-secondary)]">
                  Ваша оценка
                </span>
                <div className="flex items-center gap-1.5" role="group" aria-label="Оценка товара">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Оценка ${star} из 5`}
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)]/60 p-2 text-[var(--text-primary)] transition-transform hover:scale-105 cursor-pointer"
                    >
                      <Star
                        className={`h-5 w-5 ${star <= reviewRating ? 'fill-current' : 'opacity-25'}`}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                  <span className="font-mono-tech ml-2 text-xs text-[var(--text-muted)]">
                    {reviewRating} из 5
                  </span>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="order-review-text"
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Текст отзыва
                  </label>
                  <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                    {reviewText.length} / 1000
                  </span>
                </div>
                <textarea
                  id="order-review-text"
                  rows={4}
                  maxLength={1000}
                  value={reviewText}
                  onChange={(e) => {
                    setReviewText(e.target.value);
                    if (reviewError) setReviewError('');
                  }}
                  placeholder="Расскажите о качестве сборки, удобстве установки и стабильности..."
                  className="ui-input w-full rounded-xl px-3 py-2.5 text-sm"
                />
                {reviewError && (
                  <p className="mt-1.5 text-xs text-[var(--danger)]">{reviewError}</p>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-[var(--border)] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="inline-flex items-center justify-center rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Опубликовать отзыв
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}
      <InstructionModal
        isOpen={Boolean(instructionProduct)}
        onClose={() => setInstructionProduct(null)}
        product={instructionProduct}
      />
    </div>
  );
}
