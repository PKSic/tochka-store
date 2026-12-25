import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { gsap, ScrollTrigger, SplitText } from '../utils/gsapSetup';
import { SnowBackground } from './SnowBackground';
import { HeroCarousel3D } from './HeroCarousel3D';

export function HomeHero({ products = [] }) {
  const railRef = useRef(null);
  const titleRef = useRef(null);
  const accentPathRef = useRef(null);

  useLayoutEffect(() => {
    const rail = railRef.current;
    const stage = rail.querySelector('.home-hero-stage');
    const header = document.querySelector('[data-site-header]');
    const measureHeader = () => {
      rail.style.setProperty('--hero-header', `${header?.getBoundingClientRect().height ?? 0}px`);
    };
    measureHeader();
    const observer = new ResizeObserver(measureHeader);
    if (header) observer.observe(header);

    const media = gsap.matchMedia(rail);
    media.add(
      { all: 'all', compact: '(max-width: 700px)' },
      ({ conditions }) => {
        rail.dataset.motion = 'on';

        const split = titleRef.current
          ? SplitText.create(titleRef.current, { type: 'words, chars' })
          : null;

        const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
        if (split?.chars?.length) {
          intro.from(split.chars, {
            yPercent: 105,
            opacity: 0,
            rotateX: -20,
            duration: 0.68,
            stagger: 0.022,
          });
        }
        if (accentPathRef.current) {
          intro.fromTo(
            accentPathRef.current,
            { drawSVG: '0% 0%' },
            { drawSVG: '0% 100%', duration: 0.75, ease: 'power2.out' },
            0.15,
          );
        }
        intro
          .from('.home-hero-kicker, .home-hero-description, .home-hero-actions', {
            opacity: 0,
            y: 18,
            duration: 0.62,
            stagger: 0.08,
          }, 0.1)
          .from('[data-hero-carousel]', {
            opacity: 0,
            y: 26,
            duration: 0.72,
          }, 0.28)
          .from('.home-hero-camera', { opacity: 0.35, duration: 0.9 }, 0)
          .from('.home-hero-scroll', { opacity: 0, y: 8, duration: 0.42, clearProps: 'transform' }, 0.42);

        const camera = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: rail,
            start: () => `top ${header?.getBoundingClientRect().height ?? 0}px`,
            end: () => `+=${rail.offsetHeight - stage.offsetHeight}`,
            scrub: 0.9,
            invalidateOnRefresh: true,
          },
        });

        camera
          .to('.home-hero-camera', {
            scale: conditions.compact ? 1.85 : 2.15,
            yPercent: conditions.compact ? 7 : 10,
            ease: 'power1.inOut',
            duration: 0.76,
          }, 0)
          .to('.home-hero-foreground', {
            scale: 1.09, xPercent: 1.2, yPercent: 2, duration: 0.76,
          }, 0)
          .to('.home-hero-top', { y: -38, opacity: 0.16, duration: 0.62 }, 0.04)
          .to('[data-hero-carousel]', { y: -24, opacity: 0.22, scale: 0.96, duration: 0.64 }, 0.06)
          .to('.home-hero-scroll', { y: 12, opacity: 0, duration: 0.35 }, 0.08)
          .to('.home-hero-shade', { opacity: 0.28, duration: 0.68 }, 0.1)
          .to('.home-hero-bloom', { opacity: 0.78, scale: 1.25, duration: 0.76 }, 0)
          .to('.home-hero-progress', { scaleX: 1, duration: 0.92 }, 0)
          .to('.home-hero-camera', { opacity: 0.58, duration: 0.34, ease: 'power2.inOut' }, 0.66)
          .to('.home-hero-mist', { opacity: 1, yPercent: 0, duration: 0.28, ease: 'power2.inOut' }, 0.68)
          .to('.home-hero-top, [data-hero-carousel]', { opacity: 0, duration: 0.16 }, 0.68)
          .to('.home-hero-veil', { opacity: 0.85, duration: 0.32, ease: 'power2.inOut' }, 0.68)
          .to('.home-hero-bridge', { opacity: 1, y: 0, duration: 0.14, ease: 'power2.out' }, 0.74)
          .to('.home-hero-bridge-line', { scaleX: 1, duration: 0.16, ease: 'power2.out' }, 0.74)
          .to('.home-hero-bridge', { opacity: 0, y: -26, duration: 0.12, ease: 'power2.in' }, 0.88)
          .to('.home-hero-progress', { opacity: 0, duration: 0.1 }, 0.9);

        const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
        let mounted = true;
        document.fonts?.ready?.then(() => {
          if (mounted) ScrollTrigger.refresh();
        });

        return () => {
          mounted = false;
          cancelAnimationFrame(raf);
          split?.revert();
          delete rail.dataset.motion;
        };
      },
    );

    return () => {
      observer.disconnect();
      media.revert();
    };
  }, []);

  return (
    <section ref={railRef} className="home-hero-rail" aria-labelledby="home-title">
      <div className="home-hero-stage">
        <div className="home-hero-camera" aria-hidden="true">
          <img
            src="/images/hero-moon-voxel.webp"
            alt=""
            width="5120"
            height="2880"
            fetchPriority="high"
          />
          <div className="home-hero-foreground">
            <img src="/images/hero-moon-voxel.webp" alt="" width="5120" height="2880" />
          </div>
          <div className="home-hero-bloom" />
        </div>
        <div className="home-hero-shade" aria-hidden="true" />
        <div className="home-hero-mist" aria-hidden="true" />
        <div className="home-hero-veil" aria-hidden="true" />
        <SnowBackground
          contained
          forceLight
          flakeCount={150}
          className="pointer-events-none absolute inset-0 z-[2]"
        />
        <div className="home-hero-bridge" aria-hidden="true">
          <span className="home-hero-bridge-line" />
          <span className="font-mono-tech">ПЕРЕХОД В ВИТРИНУ</span>
          <span className="home-hero-bridge-line" />
        </div>

        <div className="home-hero-content mx-auto w-full max-w-7xl">
          <div className="home-hero-top">
            <div className="home-hero-copy">
              <div className="home-hero-intro">
                <p className="home-hero-kicker font-mono-tech"><span /> Для серверов Minecraft</p>
                <h1 ref={titleRef} id="home-title">Собери свой <em>мир.</em></h1>
                <svg
                  width="180"
                  height="4"
                  viewBox="0 0 180 4"
                  fill="none"
                  aria-hidden="true"
                  className="mt-3 block"
                >
                  <path
                    ref={accentPathRef}
                    d="M1 2 H179"
                    stroke="#b9c9ed"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                <p className="home-hero-description">
                  Готовые сборки, плагины и карты для Minecraft.
                </p>
                <div className="home-hero-actions">
                  <Link to="/catalog" className="home-hero-primary">
                    В каталог <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                  <Link to="/catalog?category=builds" className="home-hero-secondary">
                    Сборки серверов
                  </Link>
                </div>
              </div>
            </div>

            <a href="#showcase" className="home-hero-scroll">
              <span className="home-hero-scroll-icon"><ArrowDown size={18} aria-hidden="true" /></span>
              <span>К витрине</span>
            </a>
          </div>

          <HeroCarousel3D products={products} />
        </div>
        <div className="home-hero-progress" aria-hidden="true" />
      </div>
    </section>
  );
}
