import { useEffect, useRef, useState } from 'react';
import { Flame, Shield, Sparkles, X, Zap } from 'lucide-react';
import type { AbilityDef } from '../game/types';

interface WheelAbility extends AbilityDef {
  remainingCd: number;
  usable: boolean;
}

interface AbilityWheelProps {
  abilities: WheelAbility[];
  energy: number;
  maxEnergy: number;
  flasks: number;
  onSelect: (id: string) => void;
  onClose: () => void;
}

interface AbilityVisual {
  iconColor: string;
  badgeBg: string;
  burstColor: string;
  ringBorder: string;
}

function getAbilityVisual(id: string): AbilityVisual {
  switch (id) {
    case 'healing_flask':
    case 'hydra_volley':
      return {
        iconColor: 'text-[#15803d]',
        badgeBg: 'bg-[#dcfce7] border-[#4ade80]',
        burstColor: '#4ade80',
        ringBorder: 'hover:border-[#15803d]',
      };
    case 'chain_lightning':
    case 'mirrored_shield':
    case 'metis_draught':
    case 'trojan_decoy':
    case 'winged_dash':
      return {
        iconColor: 'text-[#0369a1]',
        badgeBg: 'bg-[#e0f2fe] border-[#38bdf8]',
        burstColor: '#38bdf8',
        ringBorder: 'hover:border-[#0284c7]',
      };
    case 'lion_smash':
    case 'rally_strike':
    case 'boulder_storm':
    case 'fates_trick':
      return {
        iconColor: 'text-[#b45309]',
        badgeBg: 'bg-[#fef3c7] border-[#f59e0b]',
        burstColor: '#f59e0b',
        ringBorder: 'hover:border-[#d97706]',
      };
    case 'poseidon_wave':
      return {
        iconColor: 'text-[#0f766e]',
        badgeBg: 'bg-[#ccfbf1] border-[#2dd4bf]',
        burstColor: '#2dd4bf',
        ringBorder: 'hover:border-[#0d9488]',
      };
    case 'hera_aegis':
      return {
        iconColor: 'text-[#7e22ce]',
        badgeBg: 'bg-[#f3e8ff] border-[#c084fc]',
        burstColor: '#c084fc',
        ringBorder: 'hover:border-[#9333ea]',
      };
    default:
      return {
        iconColor: 'text-[#9c3f26]',
        badgeBg: 'bg-[#fef9c3] border-[#e5b23c]',
        burstColor: '#facc15',
        ringBorder: 'hover:border-[#c99224]',
      };
  }
}

const SLOTS = [
  { pos: 'top-0 left-1/2 -translate-x-1/2 -translate-y-2', origin: { x: 210, y: 52 }, icon: Zap },
  { pos: 'right-0 top-1/2 translate-x-3 -translate-y-1/2', origin: { x: 344, y: 195 }, icon: Sparkles },
  { pos: 'bottom-0 left-1/2 -translate-x-1/2 translate-y-2', origin: { x: 210, y: 338 }, icon: Shield },
  { pos: 'left-0 top-1/2 -translate-x-3 -translate-y-1/2', origin: { x: 76, y: 195 }, icon: Flame },
];

export function AbilityWheel({
  abilities,
  energy,
  maxEnergy,
  flasks,
  onSelect,
  onClose,
}: AbilityWheelProps) {
  const [castingId, setCastingId] = useState<string | null>(null);
  const [castColor, setCastColor] = useState('#facc15');
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const castTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (castTimerRef.current !== null) {
        window.clearTimeout(castTimerRef.current);
      }
    };
  }, []);

  const launchWheelBurst = (originX: number, originY: number, color: string) => {
    const canvas = burstCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sparks = Array.from({ length: 24 }, (_, i) => {
      const ang = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 180 + Math.random() * 250;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5 + Math.random() * 3,
        isStar: i % 3 === 0,
      };
    });

    const start = performance.now();
    const duration = 220;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Expanding halo ring
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4 * (1 - t * 0.6);
      ctx.beginPath();
      ctx.arc(originX, originY, 18 + t * 115, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(originX, originY, 10 + t * 72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const dt = 0.016;
      for (const s of sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.9;
        s.vy *= 0.9;
        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.translate(s.x, s.y);
        if (s.isStar) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const r = i % 2 === 0 ? s.size * 2.1 : s.size * 0.7;
            const a = (i * Math.PI) / 4;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.strokeStyle = color;
          ctx.lineWidth = s.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-s.vx * 0.045, -s.vy * 0.045);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (t < 1) {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  };

  const handleTrigger = (ab: WheelAbility, slotIdx: number) => {
    if (!ab.usable || castingId) return;
    const reduced =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onSelect(ab.id);
      return;
    }

    const vis = getAbilityVisual(ab.id);
    const slot = SLOTS[slotIdx] ?? SLOTS[0];
    setCastingId(ab.id);
    setCastColor(vis.burstColor);
    launchWheelBurst(slot.origin.x, slot.origin.y, vis.burstColor);

    castTimerRef.current = window.setTimeout(() => {
      onSelect(ab.id);
    }, 135);
  };

  const energyPct = Math.max(0, Math.min(100, (energy / Math.max(1, maxEnergy)) * 100));

  return (
    <div
      className="wheel-backdrop-in absolute inset-0 z-30 flex items-center justify-center bg-[#1c140d]/65 backdrop-blur-[2px] p-2 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-label="Paused ability wheel"
    >
      {/* Mobile Compact 2x2 Tap Wheel */}
      <div
        className="wheel-hub-in sm:hidden w-full max-w-[336px] rounded-xl marble-panel p-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-2 px-1">
          <div className="text-xs font-bold text-[#9c3f26] tabular-nums">
            Paused · {energy}/{maxEnergy} Energy
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#164268] cursor-pointer px-2 py-0.5 whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" /> Resume
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {abilities.slice(0, 4).map((ab, idx) => {
            const Icon = SLOTS[idx].icon;
            const vis = getAbilityVisual(ab.id);
            const disabled = !ab.usable;
            const isCasting = castingId === ab.id;
            const cdPct = ab.cooldown > 0 ? Math.min(100, (ab.remainingCd / ab.cooldown) * 100) : 0;
            return (
              <button
                key={ab.id}
                type="button"
                disabled={disabled}
                onClick={() => handleTrigger(ab, idx)}
                className={`relative overflow-hidden rounded-lg p-2 text-left border-2 transition-transform duration-150 cursor-pointer ${
                  isCasting
                    ? 'scale-105 bg-[#fef9c3] border-[#e5b23c] shadow-lg'
                    : disabled
                      ? 'bg-[#e7dac2]/75 border-[#a8957a] text-[#7a6955] opacity-75 cursor-not-allowed'
                      : `bg-[#fbf6ec] border-[#b59461] text-[#241a12] active:scale-[0.97] ${vis.ringBorder}`
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold truncate">
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      disabled ? 'bg-[#d4c1a0]/60 border-[#a8957a]' : vis.badgeBg
                    }`}
                  >
                    <Icon className={`w-3 h-3 ${disabled ? 'text-[#8c7b66]' : vis.iconColor}`} />
                  </span>
                  <span className="truncate">{ab.label}</span>
                </div>
                <div className="mt-1 text-[10px] font-semibold text-[#164268] tabular-nums">
                  {ab.isFlask ? `${flasks} left` : `${ab.energyCost} energy`}
                  {ab.remainingCd > 0 ? ` · ${ab.remainingCd.toFixed(1)}s` : ''}
                </div>
                {ab.remainingCd > 0 && (
                  <div className="mt-1 h-1 rounded-full bg-[#241a12]/15 overflow-hidden">
                    <div
                      className="h-full bg-[#9c3f26] transition-[width] duration-100"
                      style={{ width: `${cdPct}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tablet/Desktop Radial Orbital Ability Wheel */}
      <div
        className="wheel-hub-in hidden sm:flex relative w-[420px] h-[390px] items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Outer Celestial Bronze Orbital Ring */}
        <div className="wheel-ring-spin absolute inset-9 rounded-full border-4 border-dashed border-[#e5b23c]/75 pointer-events-none" />
        <div className="absolute inset-10 rounded-full border-4 border-[#c99224] bg-[#241a12]/42 shadow-[0_0_40px_rgba(229,178,60,0.22)] pointer-events-none" />
        <div className="wheel-ring-spin-reverse absolute inset-[74px] rounded-full border-2 border-dotted border-[#f3ead8]/55 pointer-events-none" />

        {/* Crosshair bronze spokes */}
        <div className="absolute left-1/2 top-12 bottom-12 w-px -translate-x-1/2 bg-gradient-to-b from-[#e5b23c]/50 via-transparent to-[#e5b23c]/50 pointer-events-none" />
        <div className="absolute top-1/2 left-12 right-12 h-px -translate-y-1/2 bg-gradient-to-r from-[#e5b23c]/50 via-transparent to-[#e5b23c]/50 pointer-events-none" />

        {/* Burst Particle Canvas for Instant Cast Feedback */}
        <canvas
          ref={burstCanvasRef}
          width={420}
          height={390}
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
        />

        {castingId && (
          <div
            className="wheel-cast-burst absolute w-28 h-28 rounded-full border-4 pointer-events-none z-20"
            style={{ borderColor: castColor }}
          />
        )}

        {/* Center Sanctuary Energy Hub */}
        <div className="relative z-10 w-26 h-26 rounded-full marble-panel flex flex-col items-center justify-center text-center px-2 shadow-[0_0_24px_rgba(229,178,60,0.3)]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#9c3f26]">Paused</div>
          <div className="font-display text-base font-bold text-[#241a12] tabular-nums leading-tight">
            {energy}/{maxEnergy}
          </div>
          <div className="w-14 h-1.5 mt-1 rounded-full bg-[#241a12]/15 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#0284c7] to-[#38bdf8]"
              style={{ width: `${energyPct}%` }}
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-[#164268] hover:text-[#9c3f26] cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-3 h-3" /> Resume
          </button>
        </div>

        {/* Cardinal Ability Orbs */}
        {abilities.slice(0, 4).map((ab, idx) => {
          const slot = SLOTS[idx];
          const Icon = slot.icon;
          const vis = getAbilityVisual(ab.id);
          const disabled = !ab.usable;
          const isCasting = castingId === ab.id;
          const cdPct = ab.cooldown > 0 ? Math.min(100, (ab.remainingCd / ab.cooldown) * 100) : 0;

          return (
            <button
              key={ab.id}
              type="button"
              disabled={disabled}
              onClick={() => handleTrigger(ab, idx)}
              className={`wheel-orb-in group absolute ${slot.pos} w-[176px] rounded-xl p-2.5 text-left transition-transform duration-150 overflow-hidden cursor-pointer ${
                isCasting
                  ? 'scale-110 bg-[#fef9c3] border-2 border-[#e5b23c] shadow-[0_0_26px_rgba(250,204,21,0.75)] z-30'
                  : disabled
                    ? 'bg-[#e7dac2]/88 border-2 border-[#a8957a] text-[#7a6955] cursor-not-allowed opacity-80'
                    : `marble-panel text-[#241a12] hover:scale-105 hover:shadow-[0_0_20px_rgba(229,178,60,0.4)] ${vis.ringBorder}`
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold truncate">
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-transform duration-150 ${
                      disabled
                        ? 'bg-[#d4c1a0]/65 border-[#a8957a]'
                        : `${vis.badgeBg} group-hover:scale-110`
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${disabled ? 'text-[#8c7b66]' : vis.iconColor}`} />
                  </span>
                  <span className="truncate">{ab.label}</span>
                </span>
                <span className="text-[10px] font-bold text-[#725a45] tabular-nums shrink-0">
                  [{ab.slotKey}]
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#4a3728] leading-snug line-clamp-2">{ab.shortDesc}</p>
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold tabular-nums">
                <span className={disabled ? 'text-[#7a6955]' : 'text-[#164268]'}>
                  {ab.isFlask ? `${flasks} left` : `${ab.energyCost} energy`}
                </span>
                {ab.remainingCd > 0 ? (
                  <span className="text-[#9c3f26] font-bold">{ab.remainingCd.toFixed(1)}s</span>
                ) : (
                  <span className="text-[#15803d] font-bold">Ready</span>
                )}
              </div>
              {ab.remainingCd > 0 && (
                <div className="mt-1 h-1 rounded-full bg-[#241a12]/15 overflow-hidden">
                  <div
                    className="h-full bg-[#9c3f26] transition-[width] duration-100"
                    style={{ width: `${cdPct}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
