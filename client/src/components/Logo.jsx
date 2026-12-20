import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../utils/gsapSetup';

const CORE_SQUARE = 'M13 12.5 H19 V18.5 H13 Z';
const CORE_STAR = 'M16 10.5 L17.6 13.9 L21 15.5 L17.6 17.1 L16 20.5 L14.4 17.1 L11 15.5 L14.4 13.9 Z';

export function Logo({ className = '' }) {
  const svgRef = useRef(null);
  const coreRef = useRef(null);
  const hexRef = useRef(null);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const media = gsap.matchMedia(svg);
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const strokes = svg.querySelectorAll('[data-logo-stroke]');
      gsap.fromTo(
        strokes,
        { drawSVG: '0% 0%' },
        { drawSVG: '0% 100%', duration: 0.85, stagger: 0.09, ease: 'power2.out' },
      );
    });
    return () => media.revert();
  }, []);

  const handleEnter = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (coreRef.current) {
      gsap.to(coreRef.current, {
        morphSVG: CORE_STAR,
        duration: 0.32,
        ease: 'power2.inOut',
      });
    }
    if (hexRef.current) {
      gsap.fromTo(
        hexRef.current,
        { drawSVG: '0% 25%' },
        { drawSVG: '0% 100%', duration: 0.48, ease: 'power2.out' },
      );
    }
  };

  const handleLeave = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (coreRef.current) {
      gsap.to(coreRef.current, {
        morphSVG: CORE_SQUARE,
        duration: 0.32,
        ease: 'power2.inOut',
      });
    }
  };

  return (
    <span
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      className={`inline-flex items-center gap-2.5 select-none ${className}`}
    >
      <svg
        ref={svgRef}
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          ref={hexRef}
          data-logo-stroke
          d="M16 2L28 9V23L16 30L4 23V9L16 2Z"
          fill="var(--bg-elevated)"
          stroke="var(--accent)"
          strokeWidth="2"
        />
        <path
          d="M16 2L28 9L16 16L4 9L16 2Z"
          fill="var(--accent)"
          fillOpacity="0.18"
        />
        <path
          data-logo-stroke
          d="M16 16V30M16 16L28 9M16 16L4 9"
          stroke="var(--accent)"
          strokeWidth="1.6"
        />
        <path ref={coreRef} d={CORE_SQUARE} fill="var(--accent)" />
      </svg>
      <span className="font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
        Точка<span className="text-[var(--text-muted)]">.</span>
      </span>
    </span>
  );
}
