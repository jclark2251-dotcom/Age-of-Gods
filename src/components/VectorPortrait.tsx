import { useEffect, useRef } from 'react';
import { drawCharacter } from '../game/spriteRenderer';
import type { CharacterSpriteId } from '../game/types';

interface VectorPortraitProps {
  sprite: CharacterSpriteId;
  size?: number;
  bg?: string;
  className?: string;
  accentRings?: boolean;
  animate?: boolean;
  flip?: boolean;
  responsive?: boolean;
  auraColor?: string;
  showLaurels?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
  vRot: number;
}

export function VectorPortrait({
  sprite,
  size = 96,
  bg = '#1b2c46',
  className = '',
  accentRings = false,
  animate = false,
  flip = false,
  responsive = false,
  auraColor = '#e5b23c',
  showLaurels = false,
}: VectorPortraitProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Seed floating laurel leaves / divine motes around the portrait
    const particles: Particle[] = Array.from({ length: showLaurels ? 10 : 4 }).map(() => ({
      x: Math.random() * size,
      y: Math.random() * size,
      vx: (Math.random() - 0.5) * 16,
      vy: -10 - Math.random() * 22,
      r: showLaurels ? 3.5 + Math.random() * 2.5 : 2 + Math.random() * 2,
      color: Math.random() > 0.4 ? auraColor : '#fef08a',
      life: Math.random() * 3 + 1,
      maxLife: 4,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 3.5,
    }));

    let lastTime = performance.now();

    const drawFrame = (time: number) => {
      const dt = Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      // Illustrated backdrop
      if (bg !== 'transparent') {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, size, size);
      }

      // Dynamic Divine Aura Glow
      const pulse = animate && !prefersReduced ? 0.65 + 0.35 * Math.sin(time * 3.2) : 0.8;
      const grad = ctx.createRadialGradient(
        size * 0.5,
        size * 0.5,
        size * 0.1,
        size * 0.5,
        size * 0.5,
        size * 0.65
      );
      grad.addColorStop(0, `${auraColor}${Math.round(pulse * 65).toString(16).padStart(2, '0')}`);
      grad.addColorStop(0.7, `${auraColor}${Math.round(pulse * 22).toString(16).padStart(2, '0')}`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      if (accentRings) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.arc(size * 0.72, size * 0.28, size * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update & render floating particles / laurel leaves
      if (animate && !prefersReduced) {
        ctx.save();
        for (const p of particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vRot * dt;
          p.life -= dt;
          if (p.life <= 0 || p.y < -10) {
            p.y = size + 10;
            p.x = Math.random() * size;
            p.life = 4;
          }

          ctx.save();
          ctx.globalAlpha = Math.min(1, p.life / p.maxLife) * 0.85;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          if (showLaurels) {
            // Draw a delicate golden laurel leaf shape
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.7, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();
      }

      const bob = animate && !prefersReduced ? Math.sin(time * 2.4) * (size * 0.018) : 0;
      const sway = animate && !prefersReduced ? Math.sin(time * 1.4) * (size * 0.008) : 0;

      ctx.save();
      if (flip) {
        ctx.translate(size, 0);
        ctx.scale(-1, 1);
      }
      drawCharacter(ctx, sprite, {
        x: size * 0.5 + sway,
        y: size * 0.64 + bob,
        scale: size / 112,
        time: animate && !prefersReduced ? time : 0,
      });
      ctx.restore();
    };

    if (!animate || prefersReduced) {
      drawFrame(0);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      drawFrame(now - start);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [sprite, size, bg, accentRings, animate, flip, auraColor, showLaurels]);

  return (
    <canvas
      ref={ref}
      style={responsive ? undefined : { width: size, height: size, maxWidth: '100%' }}
      className={`block aspect-square rounded-xl border border-white/15 shrink-0 shadow-lg ${className}`}
      aria-label={`${sprite.replace(/_/g, ' ')} portrait`}
    />
  );
}
