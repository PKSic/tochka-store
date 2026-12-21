import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, MoveHorizontal, ShoppingCart } from 'lucide-react';
import { gsap, Draggable } from '../utils/gsapSetup';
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

function CarouselSlideMedia({ product }) {
  const [bwFailed, setBwFailed] = useState(false);
  const bwUrl = getBwCoverUrl(product);

  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-t-[13px] bg-[#1F2128]">
      <img
        src={product.image_url}
        alt={product.title}
        draggable={false}
        className={`h-full w-full object-cover transition-[transform,filter] duration-500 group-hover:scale-105 ${
          bwFailed || !bwUrl
            ? 'grayscale-[85%] group-data-[active=true]:grayscale-0 group-hover:grayscale-0'
            : ''
        }`}
      />
      {bwUrl && !bwFailed && (
        <img
          src={bwUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
          onError={() => setBwFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition-[transform,opacity] duration-500 group-hover:scale-105 group-data-[active=true]:opacity-0 group-hover:opacity-0"
        />
      )}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#141519]/90 to-transparent"
        aria-hidden="true"
      />
      <span className="font-mono-tech absolute left-2 top-2 z-10 rounded-md border border-white/20 bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
        {product.mc_versions}
      </span>
    </div>
  );
}

export function HeroCarousel3D({ products = [] }) {
  const viewportRef = useRef(null);
  const proxyRef = useRef(null);
  const cardRefs = useRef([]);
  const wasDraggedRef = useRef(false);
  const navigate = useNavigate();
  const { items, addItem } = useCart();
  const { showToast } = useToast();

  const slides = useMemo(() => {
    if (!products.length) return [];
    const base = products.slice(0, 6);
    while (base.length < 6) {
      base.push(products[base.length % products.length]);
    }
    return [...base, ...base];
  }, [products]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const proxy = proxyRef.current;
    if (!viewport || !proxy || !slides.length) return undefined;

    const cards = cardRefs.current.slice(0, slides.length).filter(Boolean);
    if (!cards.length) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const getSpacing = () => {
      const w = window.innerWidth;
      if (w < 640) return 204;
      if (w < 1024) return 224;
      return 252;
    };

    const state = {
      offset: 0,
      speedFactor: reducedMotion ? 0 : 1,
      interacting: false,
      hovering: false,
      lastProxyX: 0,
    };

    let speedTween = null;

    const render = () => {
      const spacing = getSpacing();
      const totalSpan = cards.length * spacing;

      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        const raw = i * spacing + state.offset;
        const d = gsap.utils.wrap(-totalSpan / 2, totalSpan / 2, raw);
        const norm = d / spacing;
        const absNorm = Math.abs(norm);

        const x = d * 0.92;
        const rotationY = gsap.utils.clamp(-42, 42, -norm * 20);
        const scale = Math.max(0.74, 1 - absNorm * 0.11);
        const opacity = absNorm > 3.6 ? 0 : Math.max(0.15, 1 - absNorm * 0.24);
        const zIndex = Math.round(60 - absNorm * 10);
        const isCenter = absNorm < 0.45;

        gsap.set(card, {
          xPercent: -50,
          yPercent: -50,
          x,
          z: 0,
          transformPerspective: 1100,
          rotationY,
          scale,
          opacity,
          zIndex,
          force3D: true,
        });

        card.dataset.active = isCenter ? 'true' : 'false';
      }
    };

    render();

    const onTick = (_time, deltaTime) => {
      if (!state.interacting && !state.hovering && !reducedMotion) {
        const dt = Math.min(deltaTime, 50) / 16.6667;
        state.offset += 0.55 * state.speedFactor * dt;
        render();
      }
    };

    gsap.ticker.add(onTick);

    const resumeAuto = () => {
      state.interacting = false;
      viewport.classList.remove('is-dragging');
      if (reducedMotion) return;
      speedTween?.kill();
      speedTween = gsap.to(state, { speedFactor: 1, duration: 0.85, ease: 'power2.out' });
    };

    let startX = 0;

    const [dragInstance] = Draggable.create(proxy, {
      trigger: viewport,
      type: 'x',
      inertia: true,
      allowContextMenu: true,
      dragClickables: false,
      throwResistance: 1400,
      onPress(e) {
        speedTween?.kill();
        state.interacting = true;
        state.speedFactor = 0;
        state.lastProxyX = this.x;
        startX = e.clientX ?? (e.touches?.[0]?.clientX || 0);
        wasDraggedRef.current = false;
        viewport.classList.add('is-dragging');
      },
      onDrag(e) {
        const curX = e.clientX ?? (e.touches?.[0]?.clientX || 0);
        if (Math.abs(curX - startX) > 6) {
          wasDraggedRef.current = true;
        }
        const dx = this.x - state.lastProxyX;
        state.lastProxyX = this.x;
        state.offset += dx;
        render();
      },
      onThrowUpdate() {
        const dx = this.x - state.lastProxyX;
        state.lastProxyX = this.x;
        state.offset += dx;
        render();
      },
      onRelease() {
        if (!this.tween) {
          resumeAuto();
        }
      },
      onThrowComplete: resumeAuto,
    });

    const onMouseEnter = () => {
      state.hovering = true;
    };
    const onMouseLeave = () => {
      state.hovering = false;
    };
    viewport.addEventListener('mouseenter', onMouseEnter);
    viewport.addEventListener('mouseleave', onMouseLeave);

    const onResize = () => render();
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      gsap.ticker.remove(onTick);
      viewport.removeEventListener('mouseenter', onMouseEnter);
      viewport.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('resize', onResize);
      speedTween?.kill();
      dragInstance?.kill();
    };
  }, [slides]);

  if (!slides.length) {
    return (
      <div className="hero-carousel-wrap">
        <div className="mx-auto flex h-[170px] max-w-md items-center justify-center rounded-2xl border border-white/10 bg-[#141519]/75 text-xs text-[#A1A6B2]">
          Загрузка популярных товаров...
        </div>
      </div>
    );
  }

  return (
    <div className="hero-carousel-wrap" data-hero-carousel>
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0A0C12]/65 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#d3ddf2] backdrop-blur-md sm:gap-2 sm:px-3 sm:py-1 sm:text-[11px] sm:tracking-[0.14em]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#b9c9ed]" aria-hidden="true" />
          Популярные решения
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0A0C12]/65 px-2.5 py-0.5 text-[10px] font-medium text-[#d3ddf2] backdrop-blur-md sm:px-3 sm:py-1 sm:text-[11px]">
          <MoveHorizontal className="h-3.5 w-3.5 text-[#b9c9ed]" aria-hidden="true" />
          <span className="hidden sm:inline">Потяните карусель</span>
          <span className="sm:hidden">Свайп</span>
        </span>
      </div>

      <div ref={viewportRef} className="hero-carousel-viewport">
        <div ref={proxyRef} className="pointer-events-none absolute left-0 top-0 h-1 w-1 opacity-0" aria-hidden="true" />
        <div className="hero-carousel-stage">
          {slides.map((product, idx) => {
            const inCart = items.some((entry) => entry.id === product.id);
            return (
            <div
              key={`${product.id}-${idx}`}
              ref={(el) => { cardRefs.current[idx] = el; }}
              role="button"
              tabIndex={idx < 6 ? 0 : -1}
              aria-label={`${product.title} — ${formatPrice(product.price)}`}
              onClick={() => {
                if (wasDraggedRef.current) return;
                navigate(`/product/${product.id}`);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/product/${product.id}`);
                }
              }}
              className="hero-carousel-card group select-none"
            >
              <CarouselSlideMedia product={product} />

              <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                  <div className="truncate text-xs font-semibold text-[#F5F6F8]">
                    {product.title}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-[#A1A6B2]">
                    {product.category_name} · {product.server_core}
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                  <span className="font-mono-tech whitespace-nowrap text-xs font-bold text-white sm:text-sm">
                    {formatPrice(product.price)}
                  </span>
                  <button
                    type="button"
                    data-clickable="true"
                    aria-label={
                      inCart
                        ? `Добавить ещё ${product.title} в корзину`
                        : `Добавить ${product.title} в корзину`
                    }
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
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
                    }}
                    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.96] cursor-pointer ${
                      inCart
                        ? 'border border-white/30 bg-white/15 text-white hover:bg-white/25'
                        : 'bg-white text-[#0A0B0E] hover:bg-[#e5e7eb]'
                    }`}
                  >
                    {inCart ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <ShoppingCart className="h-3 w-3" aria-hidden="true" />
                    )}
                    {inCart ? 'В корзине' : 'В корзину'}
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
