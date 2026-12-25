import { useLayoutEffect } from 'react';
import { gsap, ScrollTrigger, SplitText } from '../utils/gsapSetup';

export function useScrollReveal(scope, revision) {
  useLayoutEffect(() => {
    const root = scope.current;
    if (!root) return undefined;

    const splits = [];
    const ctx = gsap.context(() => {
      const blocks = root.querySelectorAll('[data-reveal]');
      for (const block of blocks) {
        const children = [...block.querySelectorAll('[data-reveal-item]')];
        if (!children.length) continue;

        gsap.from(children, {
          y: 22,
          opacity: 0,
          duration: 0.62,
          stagger: { amount: Math.min(0.35, (children.length - 1) * 0.07) },
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: block, start: 'top 92%', once: true },
        });
      }

      const splitTargets = root.querySelectorAll('[data-split-text]');
      for (const el of splitTargets) {
        const split = SplitText.create(el, { type: 'words' });
        splits.push(split);
        if (!split.words.length) continue;

        gsap.from(split.words, {
          yPercent: 100,
          opacity: 0,
          duration: 0.56,
          stagger: 0.045,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        });
      }

      const drawTargets = root.querySelectorAll('[data-draw-svg]');
      for (const svg of drawTargets) {
        const paths = svg.querySelectorAll('path, line, polyline, polygon, rect, circle');
        if (!paths.length) continue;

        gsap.fromTo(
          paths,
          { drawSVG: '0% 0%' },
          {
            drawSVG: '0% 100%',
            duration: 0.72,
            stagger: 0.06,
            ease: 'power2.out',
            scrollTrigger: { trigger: svg, start: 'top 92%', once: true },
          },
        );
      }

      const parallaxTargets = root.querySelectorAll('[data-parallax]');
      for (const el of parallaxTargets) {
        const speed = Number(el.dataset.parallax) || 18;
        gsap.fromTo(
          el,
          { y: -speed },
          {
            y: speed,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          },
        );
      }
    }, root);

    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      cancelAnimationFrame(raf);
      for (const s of splits) s.revert();
      ctx.revert();
    };
  }, [scope, revision]);
}
