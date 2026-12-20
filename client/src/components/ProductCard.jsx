import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ShoppingCart } from 'lucide-react';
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
  const navigate = useNavigate();
  const inCart = items.some((entry) => entry.id === product.id);
  const bwUrl = getBwCoverUrl(product);

  const handleAdd = (e) => {
    e.preventDefault();
    addItem(product, 1);
    setAddCount((count) => count + 1);
    showToast(`Товар «${product.title}» добавлен в корзину`);
  };

  const openCover = (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    event.preventDefault();
    navigate(`/product/${product.id}`, {
      state: { coverFrom: { left, top, width, height, time: Date.now() } },
    });
  };

  return (
    <article data-reveal-item={reveal ? "" : undefined} className="glass-card group flex flex-col overflow-hidden rounded-2xl">
      <Link to={`/product/${product.id}`} onClick={openCover} className="relative block aspect-video overflow-hidden bg-[var(--bg-elevated)]">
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
            onClick={handleAdd}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] cursor-pointer ${
              inCart
                ? 'border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
            }`}
          >
            {inCart ? (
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
