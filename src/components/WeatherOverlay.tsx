import { useEffect, useRef } from 'react';
import type { ArenaThemeId } from '../game/types';
import { WeatherParticleSystem, type WeatherPresetId } from '../game/weather';

interface WeatherOverlayProps {
  preset: WeatherPresetId;
  theme?: ArenaThemeId;
  variant?: 'contained' | 'fullscreen';
  opacity?: number;
  className?: string;
}

export function WeatherOverlay({
  preset,
  theme,
  variant = 'contained',
  opacity = 0.88,
  className = '',
}: WeatherOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const systemRef = useRef<WeatherParticleSystem | null>(null);

  useEffect(() => {
    systemRef.current?.configure(preset, theme, variant === 'fullscreen' ? 1.05 : 0.8);
  }, [preset, theme, variant]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const measure = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || window.innerWidth));
      const h = Math.max(1, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!systemRef.current) {
        systemRef.current = new WeatherParticleSystem(
          preset,
          w,
          h,
          theme,
          variant === 'fullscreen' ? 1.05 : 0.8
        );
      } else {
        systemRef.current.resize(w, h);
      }
      return { w, h };
    };

    let dims = measure();

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            dims = measure();
          })
        : null;
    ro?.observe(canvas);

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const sys = systemRef.current;
      if (sys) {
        sys.update(dt);
        ctx.clearRect(0, 0, dims.w, dims.h);
        sys.render(ctx, opacity);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      systemRef.current = null;
    };
  }, [variant, opacity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`${
        variant === 'fullscreen' ? 'fixed inset-0 z-10' : 'absolute inset-0 z-0'
      } w-full h-full pointer-events-none ${className}`}
    />
  );
}
