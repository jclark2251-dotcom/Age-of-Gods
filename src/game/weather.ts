import type { ArenaThemeId } from './types';

export type WeatherPresetId = 'olympus_storm' | 'underworld_embers' | 'aegean_sunmotes';

export interface WeatherSpec {
  id: WeatherPresetId;
  particleCount: number;
  ambientWash: string;
  colors: string[];
  accentColors: string[];
  hasLightning: boolean;
}

export function resolveWeatherPreset(theme: ArenaThemeId): WeatherPresetId {
  if (
    theme === 'othrys' ||
    theme === 'thessaly' ||
    theme === 'arima' ||
    theme === 'casius'
  ) {
    return 'olympus_storm';
  }
  if (
    theme === 'tartarus' ||
    theme === 'styx' ||
    theme === 'underworld' ||
    theme === 'labyrinth' ||
    theme === 'lerna'
  ) {
    return 'underworld_embers';
  }
  return 'aegean_sunmotes';
}

export function getWeatherSpec(preset: WeatherPresetId, theme?: ArenaThemeId): WeatherSpec {
  if (preset === 'olympus_storm') {
    return {
      id: 'olympus_storm',
      particleCount: 90,
      ambientWash: 'rgba(15, 23, 42, 0.08)',
      colors: ['rgba(203, 227, 255, 0.68)', 'rgba(147, 197, 253, 0.56)', 'rgba(224, 242, 254, 0.48)'],
      accentColors: ['#fef08a', '#bae6fd'],
      hasLightning: true,
    };
  }

  if (preset === 'underworld_embers') {
    const isStyxOrUnderworld = theme === 'styx' || theme === 'underworld';
    const isTartarusOrLerna = theme === 'tartarus' || theme === 'lerna';
    return {
      id: 'underworld_embers',
      particleCount: 68,
      ambientWash: isStyxOrUnderworld
        ? 'rgba(30, 14, 52, 0.08)'
        : isTartarusOrLerna
          ? 'rgba(6, 44, 34, 0.07)'
          : 'rgba(54, 18, 8, 0.07)',
      colors: isStyxOrUnderworld
        ? ['#c084fc', '#fb923c', '#fde047', '#f97316']
        : isTartarusOrLerna
          ? ['#34d399', '#fb923c', '#fde047', '#a3e635']
          : ['#fb923c', '#f97316', '#fde047', '#ef4444'],
      accentColors: ['#fef08a', '#fb923c'],
      hasLightning: false,
    };
  }

  if (theme === 'gorgon') {
    return {
      id: 'aegean_sunmotes',
      particleCount: 48,
      ambientWash: 'rgba(6, 78, 59, 0.05)',
      colors: ['rgba(167, 243, 208, 0.68)', 'rgba(186, 230, 253, 0.56)', 'rgba(110, 231, 183, 0.55)'],
      accentColors: ['#6ee7b7', '#bae6fd'],
      hasLightning: false,
    };
  }

  return {
    id: 'aegean_sunmotes',
    particleCount: 44,
    ambientWash: 'rgba(254, 243, 199, 0.03)',
    colors: ['rgba(254, 240, 138, 0.7)', 'rgba(253, 224, 71, 0.55)', 'rgba(255, 251, 235, 0.6)'],
    accentColors: ['#fef08a', '#f59e0b'],
    hasLightning: false,
  };
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  length: number;
  alpha: number;
  phase: number;
  freq: number;
  colorIdx: number;
}

interface SkyBolt {
  points: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
}

export class WeatherParticleSystem {
  private preset: WeatherPresetId;
  private theme?: ArenaThemeId;
  private spec: WeatherSpec;
  private width: number;
  private height: number;
  private particles: WeatherParticle[] = [];
  private time = 0;
  private nextLightningIn = 3.6;
  private flashAlpha = 0;
  private bolt: SkyBolt | null = null;

  constructor(
    preset: WeatherPresetId,
    width: number,
    height: number,
    theme?: ArenaThemeId,
    densityScale = 1
  ) {
    this.preset = preset;
    this.theme = theme;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.spec = getWeatherSpec(preset, theme);
    this.populate(densityScale);
  }

  public configure(
    preset: WeatherPresetId,
    theme?: ArenaThemeId,
    densityScale = 1
  ): void {
    if (this.preset === preset && this.theme === theme) return;
    this.preset = preset;
    this.theme = theme;
    this.spec = getWeatherSpec(preset, theme);
    this.flashAlpha = 0;
    this.bolt = null;
    this.nextLightningIn = 2.4 + Math.random() * 4.0;
    this.populate(densityScale);
  }

  public resize(width: number, height: number): void {
    const prevW = this.width;
    const prevH = this.height;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (prevW > 0 && prevH > 0) {
      const sx = this.width / prevW;
      const sy = this.height / prevH;
      for (const p of this.particles) {
        p.x *= sx;
        p.y *= sy;
      }
    }
  }

  private populate(densityScale = 1): void {
    const count = Math.max(12, Math.round(this.spec.particleCount * densityScale));
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push(this.makeParticle(true, i));
    }
  }

  private makeParticle(initialSpread: boolean, idx = 0): WeatherParticle {
    const w = this.width;
    const h = this.height;
    const colorIdx = idx % this.spec.colors.length;

    if (this.preset === 'olympus_storm') {
      const depth = 0.65 + Math.random() * 0.7;
      return {
        x: Math.random() * (w + 180) - 40,
        y: initialSpread ? Math.random() * h : -20 - Math.random() * 60,
        vx: -115 * depth,
        vy: (480 + Math.random() * 240) * depth,
        size: 1.0 + depth * 0.65,
        length: 14 + Math.random() * 14 * depth,
        alpha: 0.34 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        freq: 1,
        colorIdx,
      };
    }

    if (this.preset === 'underworld_embers') {
      return {
        x: Math.random() * w,
        y: initialSpread ? Math.random() * h : h + 12 + Math.random() * 35,
        vx: (Math.random() - 0.5) * 28,
        vy: -(46 + Math.random() * 76),
        size: 1.8 + Math.random() * 2.8,
        length: 0,
        alpha: 0.45 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        freq: 1.6 + Math.random() * 2.1,
        colorIdx,
      };
    }

    return {
      x: Math.random() * w,
      y: initialSpread ? Math.random() * h : -10 - Math.random() * 24,
      vx: 14 + Math.random() * 18,
      vy: 14 + Math.random() * 20,
      size: 1.8 + Math.random() * 2.4,
      length: 0,
      alpha: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      freq: 0.9 + Math.random() * 1.1,
      colorIdx,
    };
  }

  private spawnLightningBolt(): void {
    const startX = this.width * (0.15 + Math.random() * 0.7);
    const segments = 6 + Math.floor(Math.random() * 4);
    const points: Array<{ x: number; y: number }> = [{ x: startX, y: 0 }];
    let cx = startX;
    let cy = 0;
    const targetH = this.height * (0.42 + Math.random() * 0.34);
    for (let i = 1; i <= segments; i++) {
      cy = (targetH / segments) * i;
      cx += (Math.random() - 0.5) * 58;
      points.push({ x: cx, y: cy });
    }
    this.bolt = { points, life: 0.22, maxLife: 0.22 };
    this.flashAlpha = 0.26 + Math.random() * 0.14;
  }

  public update(dt: number): void {
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    this.time += clampedDt;

    if (this.spec.hasLightning) {
      this.nextLightningIn -= clampedDt;
      if (this.nextLightningIn <= 0) {
        this.spawnLightningBolt();
        this.nextLightningIn = 3.6 + Math.random() * 5.2;
      }
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - clampedDt * 0.95);
      }
      if (this.bolt) {
        this.bolt.life -= clampedDt;
        if (this.bolt.life <= 0) this.bolt = null;
      }
    }

    const w = this.width;
    const h = this.height;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (this.preset === 'olympus_storm') {
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        if (p.y > h + 24 || p.x < -60) {
          this.particles[i] = this.makeParticle(false, p.colorIdx);
        }
      } else if (this.preset === 'underworld_embers') {
        const curl = Math.sin(this.time * p.freq + p.phase) * 28;
        p.x += (p.vx + curl) * clampedDt;
        p.y += p.vy * clampedDt;
        if (p.y < -18 || p.x < -20 || p.x > w + 20) {
          this.particles[i] = this.makeParticle(false, p.colorIdx);
        }
      } else {
        const drift = Math.sin(this.time * p.freq + p.phase) * 14;
        p.x += (p.vx + drift) * clampedDt;
        p.y += p.vy * clampedDt;
        if (p.y > h + 16 || p.x > w + 20) {
          p.x = -12 + Math.random() * (w * 0.6);
          p.y = -10;
        }
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, globalOpacity = 1): void {
    if (globalOpacity <= 0.01) return;
    const w = this.width;
    const h = this.height;

    ctx.save();

    // Subtle regional atmospheric tint
    ctx.globalAlpha = globalOpacity;
    ctx.fillStyle = this.spec.ambientWash;
    ctx.fillRect(0, 0, w, h);

    if (this.preset === 'underworld_embers') {
      const glow = ctx.createLinearGradient(0, h * 0.55, 0, h);
      glow.addColorStop(0, 'rgba(0,0,0,0)');
      glow.addColorStop(1, 'rgba(194, 65, 12, 0.14)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);
    }

    // Thunder sky illumination + distant forked lightning bolt
    if (this.spec.hasLightning && this.flashAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha * globalOpacity;
      const sky = ctx.createRadialGradient(w * 0.52, h * 0.12, 20, w * 0.52, h * 0.25, w * 0.72);
      sky.addColorStop(0, '#fef9c3');
      sky.addColorStop(0.4, '#bae6fd');
      sky.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    if (this.bolt && this.bolt.points.length > 1) {
      const bAlpha = (this.bolt.life / this.bolt.maxLife) * globalOpacity;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer storm-blue aura
      ctx.globalAlpha = bAlpha * 0.55;
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(this.bolt.points[0].x, this.bolt.points[0].y);
      for (let i = 1; i < this.bolt.points.length; i++) {
        ctx.lineTo(this.bolt.points[i].x, this.bolt.points[i].y);
      }
      ctx.stroke();

      // Inner white-gold core
      ctx.globalAlpha = bAlpha * 0.92;
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Draw individual weather particles
    for (const p of this.particles) {
      const color = this.spec.colors[p.colorIdx];
      if (this.preset === 'olympus_storm') {
        const dx = (p.vx / Math.max(1, p.vy)) * p.length;
        ctx.globalAlpha = p.alpha * globalOpacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + dx, p.y + p.length);
        ctx.stroke();
      } else if (this.preset === 'underworld_embers') {
        const flicker = 0.72 + 0.28 * Math.sin(this.time * 7 + p.phase);
        const fadeNearTop = p.y < h * 0.25 ? Math.max(0.15, p.y / (h * 0.25)) : 1;
        ctx.globalAlpha = p.alpha * flicker * fadeNearTop * globalOpacity;

        // Soft glowing ember halo
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.9, 0, Math.PI * 2);
        ctx.globalAlpha *= 0.28;
        ctx.fill();

        // Crisp hot ember spark
        ctx.globalAlpha = p.alpha * flicker * fadeNearTop * globalOpacity;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.78, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const shimmer = 0.68 + 0.32 * Math.sin(this.time * 2.8 + p.phase);
        ctx.globalAlpha = p.alpha * shimmer * globalOpacity;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
