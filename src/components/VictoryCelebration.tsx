import { useEffect, useRef } from 'react';

interface LaurelParticle {
  kind: 'laurel' | 'confetti';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  rot: number;
  vRot: number;
  flip: number;
  vFlip: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  color: string;
  accentColor: string;
  alpha: number;
  fadeRate: number;
}

const CONFETTI_COLORS = [
  '#f5c542', // Olympian gold
  '#fde68a', // Sunlit pale gold
  '#d97706', // Burnished bronze
  '#9c3f26', // Terracotta crimson
  '#2563eb', // Aegean blue
  '#84a948', // Olive laurel green
  '#fbf6ec', // Parian marble
];

const LAUREL_SHADES = [
  ['#fde68a', '#b45309'],
  ['#facc15', '#92400e'],
  ['#f5c542', '#78350f'],
  ['#fef08a', '#a16207'],
];

function drawLaurelLeaf(
  ctx: CanvasRenderingContext2D,
  size: number,
  fill: string,
  vein: string
): void {
  const len = size;
  const wid = size * 0.44;
  ctx.beginPath();
  ctx.moveTo(-len * 0.55, 0);
  ctx.bezierCurveTo(-len * 0.18, -wid, len * 0.28, -wid * 0.85, len * 0.58, 0);
  ctx.bezierCurveTo(len * 0.28, wid * 0.85, -len * 0.18, wid, -len * 0.55, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.strokeStyle = vein;
  ctx.lineWidth = Math.max(0.8, size * 0.08);
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.lineTo(len * 0.44, 0);
  ctx.stroke();
}

export function VictoryCelebration() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: LaurelParticle[] = [];

    const spawnBurst = (originX: number, originY: number, dirX: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const isLaurel = i % 3 === 0;
        const speed = 220 + Math.random() * 440;
        const angle =
          dirX > 0
            ? -Math.PI * 0.42 + Math.random() * (Math.PI * 0.34)
            : -Math.PI * 0.58 - Math.random() * (Math.PI * 0.34);
        const shade = LAUREL_SHADES[i % LAUREL_SHADES.length];
        particles.push({
          kind: isLaurel ? 'laurel' : 'confetti',
          x: originX + (Math.random() - 0.5) * 40,
          y: originY + (Math.random() - 0.5) * 30,
          vx: Math.cos(angle) * speed * (0.65 + Math.random() * 0.55),
          vy: Math.sin(angle) * speed - 80,
          size: isLaurel ? 14 + Math.random() * 10 : 7 + Math.random() * 6,
          aspect: 0.48 + Math.random() * 0.32,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 5.2,
          flip: Math.random() * Math.PI * 2,
          vFlip: 3.2 + Math.random() * 4.5,
          swayAmp: isLaurel ? 42 + Math.random() * 34 : 18 + Math.random() * 18,
          swayFreq: 1.6 + Math.random() * 1.4,
          swayPhase: Math.random() * Math.PI * 2,
          color: isLaurel ? shade[0] : CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          accentColor: shade[1],
          alpha: 1,
          fadeRate: 0.14 + Math.random() * 0.08,
        });
      }
    };

    const spawnShower = (count: number) => {
      for (let i = 0; i < count; i++) {
        const isLaurel = i % 2 === 0;
        const shade = LAUREL_SHADES[i % LAUREL_SHADES.length];
        particles.push({
          kind: isLaurel ? 'laurel' : 'confetti',
          x: Math.random() * width,
          y: -20 - Math.random() * (height * 0.55),
          vx: (Math.random() - 0.5) * 55,
          vy: 95 + Math.random() * 135,
          size: isLaurel ? 15 + Math.random() * 11 : 7 + Math.random() * 6,
          aspect: 0.48 + Math.random() * 0.32,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 3.8,
          flip: Math.random() * Math.PI * 2,
          vFlip: 2.6 + Math.random() * 4.0,
          swayAmp: isLaurel ? 46 + Math.random() * 38 : 22 + Math.random() * 20,
          swayFreq: 1.4 + Math.random() * 1.3,
          swayPhase: Math.random() * Math.PI * 2,
          color: isLaurel ? shade[0] : CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          accentColor: shade[1],
          alpha: 0.96,
          fadeRate: 0.11 + Math.random() * 0.07,
        });
      }
    };

    // Dual heroic side-cannon bursts + lush canopy shower of golden laurel leaves
    spawnBurst(width * 0.12, height * 0.68, 1, 46);
    spawnBurst(width * 0.88, height * 0.68, -1, 46);
    spawnShower(72);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let waveTwoDone = false;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (!waveTwoDone && elapsed > 0.65) {
        waveTwoDone = true;
        spawnShower(38);
      }

      ctx.clearRect(0, 0, width, height);

      let alive = 0;
      for (const p of particles) {
        if (p.alpha <= 0.01) continue;

        const gravity = p.kind === 'laurel' ? 170 : 320;
        const drag = p.kind === 'laurel' ? 0.985 : 0.99;

        p.vx *= drag;
        p.vy = p.vy * drag + gravity * dt;
        const maxFall = p.kind === 'laurel' ? 155 : 260;
        if (p.vy > maxFall) p.vy = maxFall;

        const swayVx = Math.cos(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;
        p.x += (p.vx + swayVx) * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        p.flip += p.vFlip * dt;

        if (elapsed > 3.0 || p.y > height * 0.82) {
          p.alpha -= p.fadeRate * dt;
        }
        if (p.y > height + 40) {
          p.alpha = 0;
        }
        if (p.alpha <= 0.01) continue;

        alive++;
        const scaleY = Math.max(0.22, Math.abs(Math.cos(p.flip)));

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, scaleY);

        if (p.kind === 'laurel') {
          ctx.shadowColor = 'rgba(245, 197, 66, 0.35)';
          ctx.shadowBlur = 6;
          drawLaurelLeaf(ctx, p.size, p.color, p.accentColor);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.5, -p.size * p.aspect * 0.5, p.size, p.size * p.aspect);
        }

        ctx.restore();
      }

      if (alive > 0 && elapsed < 7.5) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 w-full h-full pointer-events-none"
    />
  );
}
