import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Cpu,
  KeyRound,
  Layers,
  Minus,
  Plus,
  QrCode,
  ShoppingCart,
  Star,
  Tag,
} from 'lucide-react';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { InstructionModal } from '../components/InstructionModal';
import { ProductCard } from '../components/ProductCard';
import { ProductPageSkeleton } from '../components/Skeletons';
import { formatDate, formatPrice } from '../utils/format';
import { getProductReviews } from '../utils/reviews';

export function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('description');
  const [bwFailed, setBwFailed] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [instructionOpen, setInstructionOpen] = useState(false);
  const page = useRef(null);
  useScrollReveal(page, related.length);
  const { items, addItem, updateQuantity } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    setReviews(getProductReviews(id));
  }, [id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setActiveTab('description');
    setBwFailed(false);
    setInstructionOpen(false);
    setRelated([]);
    api.getProductById(id)
      .then((item) => {
        if (!active) return;
        setProduct(item);
        api.getProducts({ category: item.category_slug })
          .then((list) => {
            if (active) setRelated(list.filter((entry) => entry.id !== item.id).slice(0, 3));
          })
          .catch(() => {});
      })
      .catch((err) => {
        if (active) setError(err.status === 404 ? 'Товар не найден' : 'Не удалось загрузить товар');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ProductPageSkeleton />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          {error || 'Товар не найден'}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {error === 'Не удалось загрузить товар' ? 'Обновите страницу, чтобы повторить попытку.' : 'Возможно, позиция была удалена или ссылка устарела.'}
        </p>
        <Link
          to="/catalog"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Вернуться в каталог
        </Link>
      </div>
    );
  }

  const cartEntry = items.find((entry) => entry.id === product.id);
  const hasKeyLimit = product.keys_left !== null && product.keys_left !== undefined;
  const keysLeft = hasKeyLimit ? Math.max(0, Number(product.keys_left)) : null;
  const keysTotal = hasKeyLimit ? Math.max(keysLeft, Number(product.keys_total || keysLeft)) : null;
  const isOutOfKeys = hasKeyLimit && keysLeft <= 0;
  const reachedKeyLimit = hasKeyLimit && Boolean(cartEntry) && cartEntry.quantity >= keysLeft;

  const averageRating = reviews.length
    ? (reviews.reduce((sum, entry) => sum + Number(entry.rating || 5), 0) / reviews.length).toFixed(1)
    : '5.0';

  const handleAdd = () => {
    const res = addItem(product, 1);
    if (!res.ok) {
      if (res.reason === 'out_of_stock') {
        showToast(`Ключи для «${product.title}» закончились`, 'error');
      } else {
        showToast(`Доступно только ${res.limit} ключей для «${product.title}»`, 'info');
      }
      return;
    }
    showToast(`Товар «${product.title}» добавлен в корзину`);
  };

  const handleIncrement = () => {
    if (!cartEntry) return;
    const res = updateQuantity(product.id, cartEntry.quantity + 1, keysLeft);
    if (!res.ok && res.reason === 'limit') {
      showToast(`Доступно только ${res.limit} ключей для «${product.title}»`, 'info');
    }
  };

  const handleQuickSbp = () => {
    if (!cartEntry) {
      const res = addItem(product, 1);
      if (!res.ok) {
        showToast(`Ключи для «${product.title}» закончились`, 'error');
        return;
      }
    }
    navigate('/cart?pay=sbp');
  };

  return (
    <div ref={page} className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
        <Link to="/" className="hover:text-[var(--text-primary)]">
          Главная
        </Link>
        <span>/</span>
        <Link to="/catalog" className="hover:text-[var(--text-primary)]">
          Каталог
        </Link>
        <span>/</span>
        <Link
          to={`/catalog?category=${product.category_slug}`}
          className="hover:text-[var(--text-primary)]"
        >
          {product.category_name}
        </Link>
        <span>/</span>
        <span className="truncate text-[var(--text-primary)]">{product.title}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        <div className="min-w-0 lg:col-span-7">
          <div className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] [transform:translateZ(0)]">
            <div className="relative aspect-video overflow-hidden bg-[var(--bg-elevated)]">
              <img
                src={product.image_url}
                alt={product.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {!bwFailed && (
                <img
                  src={product.image_bw_url || product.image_url.replace(/\.png$/, '-bw.png')}
                  alt=""
                  aria-hidden="true"
                  onError={() => setBwFailed(true)}
                  className="absolute inset-0 h-full w-full object-cover transition-[transform,opacity] duration-500 group-hover:scale-105 group-hover:opacity-0"
                />
              )}
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
          <div className="glass-panel rounded-2xl p-5 sm:p-6 lg:sticky lg:top-24">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]">
                {product.category_name}
              </span>
              <span className="font-mono-tech rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
                MC {product.mc_versions}
              </span>
              <span className="font-mono-tech rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-primary)]">
                {product.server_core}
              </span>
            </div>

            <h1 className="font-display mt-4 text-xl font-bold leading-snug text-[var(--text-primary)] sm:text-2xl">
              {product.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {product.short_desc}
            </p>

            <div className="mt-6 border-y border-[var(--border)] py-4">
              <div className="text-xs text-[var(--text-muted)]">Стоимость цифровой лицензии</div>
              <div className="font-mono-tech mt-1 text-3xl font-bold text-[var(--text-primary)]">
                {formatPrice(product.price)}
              </div>
              {hasKeyLimit && (
                <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      Лимитированный выпуск
                    </span>
                    <span className={`font-mono-tech font-semibold ${isOutOfKeys ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]'}`}>
                      {isOutOfKeys ? 'Нет ключей' : `${keysLeft} из ${keysTotal}`}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${isOutOfKeys ? 'bg-[var(--danger)]' : 'bg-[var(--accent)]'}`}
                      style={{ width: `${keysTotal > 0 ? Math.min(100, (keysLeft / keysTotal) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5">
              {cartEntry ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between rounded-lg border border-[var(--border-strong)] bg-[var(--accent-soft)] px-4 py-2.5">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                      <CheckCircle2 className="h-4 w-4" />
                      В корзине: {cartEntry.quantity} шт.
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, cartEntry.quantity - 1)}
                        aria-label="Уменьшить количество"
                        className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={reachedKeyLimit}
                        onClick={handleIncrement}
                        aria-label="Увеличить количество"
                        className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <Link
                    to="/cart"
                    className="inline-flex w-full items-center justify-center rounded-xl bg-[var(--accent)] py-3 text-sm font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                  >
                    Перейти в корзину
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isOutOfKeys}
                  onClick={handleAdd}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3.5 text-sm font-bold text-[var(--accent-fg)] transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <ShoppingCart className="h-4 w-4" />
                  {isOutOfKeys ? 'Ключи закончились' : 'Добавить в корзину'}
                </button>
              )}
              <button
                type="button"
                disabled={isOutOfKeys && !cartEntry}
                onClick={handleQuickSbp}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-3 text-sm font-semibold text-[var(--text-primary)] transition-[border-color,background-color,transform] duration-150 hover:border-[var(--border-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                Оплатить по СБП (QR)
              </button>
              <button
                type="button"
                onClick={() => setInstructionOpen(true)}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/60 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition-[border-color,background-color] duration-150 hover:border-[var(--border-hover)] cursor-pointer"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Инструкция по установке
              </button>
              <p className="mt-2.5 text-center text-[11px] text-[var(--text-muted)]">
                Мгновенный доступ после подтверждения · Архив проверен
              </p>
            </div>

            <dl className="mt-6 space-y-3 border-t border-[var(--border)] pt-5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <Tag className="h-4 w-4 text-[var(--text-muted)]" />
                  Категория
                </dt>
                <dd className="font-medium text-[var(--text-primary)]">{product.category_name}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <Layers className="h-4 w-4 text-[var(--text-muted)]" />
                  Версии Minecraft
                </dt>
                <dd className="font-mono-tech text-[var(--text-primary)]">{product.mc_versions}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <Cpu className="h-4 w-4 text-[var(--text-muted)]" />
                  Ядро сервера
                </dt>
                <dd className="font-mono-tech text-[var(--text-primary)]">{product.server_core}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[var(--text-secondary)]">Обновлено</dt>
                <dd className="font-mono-tech text-xs text-[var(--text-muted)]">
                  {formatDate(product.created_at)}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7 lg:col-start-1">
          <div className="glass-panel min-w-0 max-w-full overflow-hidden rounded-2xl p-4 sm:p-6">
            <div className="border-b border-[var(--border)] pb-4">
              <div className="ui-segmented grid w-full grid-cols-2 sm:inline-flex sm:w-auto sm:flex-nowrap" role="tablist" aria-label="Сведения о товаре">
                {[
                  { id: 'description', label: 'Описание' },
                  { id: 'features', label: 'Особенности' },
                  { id: 'install', label: 'Установка' },
                  { id: 'reviews', label: `Отзывы (${reviews.length})` },
                ].map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-active={active}
                      onClick={() => setActiveTab(tab.id)}
                      className="ui-segmented-btn justify-center px-2.5 text-xs sm:flex-none sm:px-3.5"
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeTab === 'description' && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                {product.full_desc}
              </p>
            )}

            {activeTab === 'features' && (
              <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-primary)]" />
                  <span>Полная совместимость с {product.server_core} ({product.mc_versions}).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-primary)]" />
                  <span>Оптимизированные конфиги без лишней нагрузки на основной поток сервера.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-primary)]" />
                  <span>Подробная структура файлов и готовые права доступа для быстрого старта.</span>
                </li>
              </ul>
            )}

            {activeTab === 'install' && (
              <div className="mt-4 space-y-4">
                <ol className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tech mt-0.5 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
                      01
                    </span>
                    <span>Скачайте архив после демонстрационного оформления заказа.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tech mt-0.5 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
                      02
                    </span>
                    <span>Перенесите содержимое в каталог {product.category_slug === 'mods' ? 'mods/' : 'сервера'} ({product.server_core}).</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tech mt-0.5 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
                      03
                    </span>
                    <span>Запустите Minecraft {product.mc_versions} и проверьте консоль.</span>
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => setInstructionOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  Открыть окно инструкции
                </button>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/55 p-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tech text-2xl font-bold text-[var(--text-primary)]">
                      {averageRating}
                    </span>
                    <div>
                      <div className="flex items-center gap-0.5 text-[var(--text-primary)]" aria-label={`Средняя оценка ${averageRating} из 5`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= Math.round(Number(averageRating)) ? 'fill-current' : 'opacity-30'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        На основе {reviews.length} отзывов покупателей
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/orders"
                    className="inline-flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)]"
                  >
                    Оставить отзыв в «Моих заказах»
                  </Link>
                </div>

                <div className="modal-entrance grid min-w-0 gap-4 md:grid-cols-2">
                  {reviews.map((review) => (
                    <article
                      key={review.id}
                      className="flex min-w-0 max-w-full flex-col justify-between overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/55 p-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="min-w-0 break-words [overflow-wrap:anywhere] text-sm font-bold text-[var(--text-primary)]">
                            {review.author}
                          </span>
                          <span className="font-mono-tech shrink-0 text-[11px] text-[var(--text-muted)]">
                            {formatDate(review.date)}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-0.5 text-[var(--text-primary)]" aria-label={`Оценка ${review.rating} из 5`}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-3.5 w-3.5 ${star <= review.rating ? 'fill-current' : 'opacity-30'}`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <p className="mt-2.5 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-[var(--text-secondary)]">
                          {review.text}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14 border-t border-[var(--border)] pt-10">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Похожие товары
          </h2>
          <div data-reveal className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} reveal />
            ))}
          </div>
        </section>
      )}
      <InstructionModal
        isOpen={instructionOpen}
        onClose={() => setInstructionOpen(false)}
        product={product}
      />
    </div>
  );
}
