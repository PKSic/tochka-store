import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, KeyRound, ShoppingCart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../utils/format';

function getBwCoverUrl(product) {
  if (product.image_bw_url) return product.image_bw_url;
  if (product.image_url && product.image_url.endsWith('.png')) {
    return product.image_url.replace(/\.png$/, '-bw.png');
  }
  return '';
}

export function ProductCard({ product, reveal }) {
  const { items, addItem } = useCart();
  const { showToast } = useToast();
  const [bwFailed, setBwFailed] = useState(false);
  const [addCount, setAddCount] = useState(0);
  const inCart = items.some((entry) => entry.id === product.id);
  const bwUrl = getBwCoverUrl(product);
  const hasKeyLimit = product.keys_left !== null && product.keys_left !== undefined;
  const isOutOfKeys = hasKeyLimit && Number(product.keys_left) <= 0;

  const handleAdd = (e) => {
    e.preventDefault();
    const res = addItem(product, 1);
    if (!res.ok) {
      if (res.reason === 'out_of_stock') {
        showToast(`Ключи для «${product.title}» закончились`, 'error');
      } else {
        showToast(`Доступно только ${res.limit} ключей для «${product.title}»`, 'info');
      }
      return;
    }
    setAddCount((count) => count + 1);
    showToast(`Товар «${product.title}» добавлен в корзину`);
  };

  return (
    <article data-reveal-item={reveal ? "" : undefined} className="glass-card group flex min-w-0 flex-col overflow-hidden rounded-2xl">
      <Link to={`/product/${product.id}`} className="relative block aspect-video overflow-hidden bg-[var(--bg-elevated)]">
        <img
          src={product.image_url}
          alt={product.title}
          loading="lazy"
          className={`h-full w-full object-cover transition-[transform,opacity,filter] duration-500 group-hover:scale-105 ${
            bwFailed || !bwUrl ? 'grayscale-[80%] group-hover:grayscale-0' : ''
          }`}
        />
        {bwUrl && !bwFailed && (
          <img
            src={bwUrl}
            alt=""
            aria-hidden="true"
            loading="lazy"
            onError={() => setBwFailed(true)}
            className="absolute inset-0 h-full w-full object-cover transition-[transform,opacity,filter] duration-500 group-hover:scale-105 group-hover:opacity-0"
          />
        )}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/55 to-transparent"
          aria-hidden="true"
        />
        <span className="font-mono-tech absolute left-3 top-3 z-10 rounded-md border border-white/20 bg-black/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
          {product.mc_versions}
        </span>
        {hasKeyLimit && (
          <span className={`font-mono-tech absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium backdrop-blur-sm ${
            isOutOfKeys
              ? 'border-red-400/40 bg-red-950/80 text-red-100'
              : 'border-amber-300/40 bg-black/80 text-amber-200'
          }`}>
            <KeyRound className="h-3 w-3" aria-hidden="true" />
            {isOutOfKeys ? 'Нет ключей' : `${product.keys_left} кл.`}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <span className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
            {product.category_name}
          </span>
          <span className="font-mono-tech rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-primary)]">
            {product.server_core}
          </span>
        </div>

        <Link
          to={`/product/${product.id}`}
          className="line-clamp-2 text-base font-semibold leading-snug text-[var(--text-primary)] transition-opacity group-hover:opacity-85"
        >
          {product.title}
        </Link>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
          {product.short_desc}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
          <span className="font-mono-tech text-lg font-bold text-[var(--text-primary)]">
            {formatPrice(product.price)}
          </span>

          <button
            type="button"
            disabled={isOutOfKeys && !inCart}
            onClick={handleAdd}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
              inCart
                ? 'border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
            }`}
          >
            {isOutOfKeys && !inCart ? (
              'Распродано'
            ) : inCart ? (
              <>
                <Check key={addCount} className={`h-3.5 w-3.5 ${addCount ? 'cart-feedback' : ''}`} />
                В корзине
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5" />
                В корзину
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
