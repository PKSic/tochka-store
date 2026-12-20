import { useEffect, useRef, useState } from 'react';
import { useSnow } from '../context/SnowContext';
import { useTheme } from '../context/ThemeContext';

const FLAKE_COUNT = 220;
const CURSOR_RADIUS = 76;
const MAX_DISPLACEMENT = 9;

function createFlake(width, height, randomY = false) {
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -Math.random() * 60,
    radius: 0.9 + Math.random() * 2.5,
    speedY: 0.4 + Math.random() * 1.05,
    driftAmp: 0.18 + Math.random() * 0.42,
    driftPhase: Math.random() * Math.PI * 2,
    alpha: 0.25 + Math.random() * 0.63,
    offsetX: 0,
    offsetY: 0,
  };
}

export function SnowBackground({
  className = 'pointer-events-none fixed inset-0 z-0',
  contained = false,
  forceLight = false,
  flakeCount = FLAKE_COUNT,
} = {}) {
  const { snowEnabled } = useSnow();
  const { theme } = useTheme();
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const canvasRef = useRef(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => setReducedMotion(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    if (!snowEnabled || reducedMotion) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const box = contained ? canvas.parentElement : null;
      width = box ? box.clientWidth : window.innerWidth;
      height = box ? box.clientHeight : window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver = contained && canvas.parentElement ? new ResizeObserver(resize) : null;
    if (resizeObserver) resizeObserver.observe(canvas.parentElement);

    const flakes = Array.from({ length: flakeCount }, () =>
      createFlake(width, height, true)
    );

    const pointer = { x: -9999, y: -9999, active: false };

    const handlePointerMove = (e) => {
      if (contained) {
        const rect = canvas.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = pointer.x >= 0 && pointer.x <= rect.width && pointer.y >= 0 && pointer.y <= rect.height;
      } else {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);

    let rafId = 0;

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      const rgb = forceLight || themeRef.current === 'dark' ? '245, 246, 248' : '30, 34, 42';

      for (let i = 0; i < flakes.length; i += 1) {
        const flake = flakes[i];
        flake.y += flake.speedY;
        flake.driftPhase += 0.015;
        flake.x += Math.sin(flake.driftPhase) * flake.driftAmp;

        if (flake.y > height + 12) {
          flake.y = -10;
          flake.x = Math.random() * width;
          flake.offsetX = 0;
          flake.offsetY = 0;
        }
        if (flake.x > width + 10) flake.x = -10;
        if (flake.x < -10) flake.x = width + 10;

        let targetOffsetX = 0;
        let targetOffsetY = 0;

        if (pointer.active) {
          const dx = flake.x - pointer.x;
          const dy = flake.y - pointer.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < CURSOR_RADIUS * CURSOR_RADIUS && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const force = ((CURSOR_RADIUS - dist) / CURSOR_RADIUS) * MAX_DISPLACEMENT;
            targetOffsetX = (dx / dist) * force;
            targetOffsetY = (dy / dist) * force;
          }
        }

        flake.offsetX += (targetOffsetX - flake.offsetX) * 0.14;
        flake.offsetY += (targetOffsetY - flake.offsetY) * 0.14;

        ctx.beginPath();
        ctx.arc(
          flake.x + flake.offsetX,
          flake.y + flake.offsetY,
          flake.radius,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = `rgba(${rgb}, ${flake.alpha})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [snowEnabled, reducedMotion, contained, forceLight, flakeCount]);

  if (!snowEnabled || reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
    />
  );
}
