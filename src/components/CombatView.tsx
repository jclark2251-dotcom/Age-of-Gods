import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  CircleDot,
  Flame,
  Shield,
  Swords,
  Target,
  Wind,
  Zap,
} from 'lucide-react';
import { CombatEngine } from '../game/engine';
import type { ChapterDef, CombatSnapshot, InterludeBoon, ProgressState } from '../game/types';
import { AbilityWheel } from './AbilityWheel';
import { BossIntroOverlay } from './BossIntroOverlay';
import { StoryInterludeModal } from './StoryInterludeModal';

interface CombatViewProps {
  chapter: ChapterDef;
  progress: ProgressState;
  onExit: () => void;
  onToggleMute?: () => void;
  onOutcome: (
    outcome: 'victory' | 'defeat',
    bonusAmbrosia: number,
    objectiveResult?: { title: string; rewardAmbrosia: number }
  ) => void;
}

export function CombatView({ chapter, progress, onExit, onToggleMute, onOutcome }: CombatViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const castOverlayRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CombatEngine | null>(null);
  const lastCastSeqRef = useRef(0);
  const lastBurstSeqRef = useRef(0);
  const shakeTimerRef = useRef<number | null>(null);
  const calloutTimerRef = useRef<number | null>(null);
  const [snap, setSnap] = useState<CombatSnapshot | null>(null);
  const [frameShakeMode, setFrameShakeMode] = useState<'none' | 'light' | 'heavy'>('none');
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const [castCallout, setCastCallout] = useState<{
    seq: number;
    label: string;
    color: string;
    kind?: 'heavy_combo' | 'god_power';
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    lastCastSeqRef.current = 0;
    lastBurstSeqRef.current = 0;
    setCastCallout(null);
    setFrameShakeMode('none');
    const engine = new CombatEngine(
      canvas,
      chapter,
      progress,
      (nextSnap) => setSnap(nextSnap),
      (result, bonusAmbrosia, objectiveResult) => onOutcome(result, bonusAmbrosia, objectiveResult)
    );
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
    };
  }, [chapter, progress, onOutcome]);

  useEffect(() => {
    const burst = snap?.lastBurst ?? (snap?.lastCast ? {
      seq: snap.lastCast.seq,
      kind: 'god_power' as const,
      label: snap.lastCast.label,
      color: snap.lastCast.color,
      secondaryColor: snap.lastCast.secondaryColor,
      heavy: snap.lastCast.heavy,
      xNorm: snap.heroPosNorm?.x ?? 0.5,
      yNorm: snap.heroPosNorm?.y ?? 0.5,
    } : null);

    if (!burst || burst.seq <= lastBurstSeqRef.current) return;
    lastBurstSeqRef.current = burst.seq;

    setCastCallout({
      seq: burst.seq,
      label: burst.label,
      color: burst.color,
      kind: burst.kind,
    });
    if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
    calloutTimerRef.current = window.setTimeout(
      () => setCastCallout(null),
      burst.kind === 'heavy_combo' ? 800 : 920
    );

    const reduced =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    setFrameShakeMode('none');
    requestAnimationFrame(() => {
      setFrameShakeMode(burst.heavy ? 'heavy' : 'light');
    });
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(
      () => setFrameShakeMode('none'),
      burst.heavy ? 290 : 190
    );

    const overlay = castOverlayRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;

    const w = overlay.width;
    const h = overlay.height;
    const ox = (burst.xNorm ?? 0.5) * w;
    const oy = (burst.yNorm ?? 0.5) * h;

    // High-impact particle system with distinct shapes (stars, diamonds, streaks, embers)
    const count = burst.heavy ? 58 : 34;
    const hasAngle = typeof burst.angle === 'number';
    const particles = Array.from({ length: count }, (_, i) => {
      let ang: number;
      if (hasAngle && Math.random() < 0.65) {
        // Directional cone biased along the weapon combo cleave vector
        ang = (burst.angle ?? 0) + (Math.random() - 0.5) * Math.PI * 0.85;
      } else {
        // 360-degree radial explosion
        ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.32;
      }
      const spd = (burst.heavy ? 220 : 160) + Math.random() * (burst.heavy ? 420 : 260);
      const palette = [burst.color, burst.secondaryColor, '#ffffff', '#fde047'];
      const pColor = palette[i % palette.length];
      const pType = i % 4 === 0 ? 'star' : i % 4 === 1 ? 'diamond' : i % 4 === 2 ? 'streak' : 'ember';
      return {
        x: ox,
        y: oy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.2 + Math.random() * 3.6,
        color: pColor,
        type: pType,
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 14,
      };
    });

    const start = performance.now();
    const duration = burst.heavy ? 490 : 350;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      ctx.clearRect(0, 0, w, h);

      // 1. Instant screen-space radial flare
      if (t < 0.28) {
        const flashAlpha = (1 - t / 0.28) * (burst.heavy ? 0.35 : 0.22);
        const grad = ctx.createRadialGradient(ox, oy, 8, ox, oy, burst.heavy ? 380 : 220);
        grad.addColorStop(0, burst.color);
        grad.addColorStop(0.42, burst.secondaryColor);
        grad.addColorStop(1, 'transparent');
        ctx.save();
        ctx.globalAlpha = flashAlpha;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 2. Multi-layered concentric shockwave ripples
      const ease1 = 1 - Math.pow(1 - t, 2.6);
      ctx.save();

      // Primary expanding shockwave ripple
      ctx.globalAlpha = (1 - t) * 0.88;
      ctx.strokeStyle = burst.color;
      ctx.lineWidth = (burst.heavy ? 8.5 : 5.5) * (1 - t * 0.72);
      ctx.beginPath();
      ctx.arc(ox, oy, 16 + ease1 * (burst.heavy ? 295 : 180), 0, Math.PI * 2);
      ctx.stroke();

      // Secondary lagging harmonic ripple
      const t2 = Math.max(0, (t - 0.08) / 0.92);
      if (t2 > 0) {
        const ease2 = 1 - Math.pow(1 - t2, 2.4);
        ctx.globalAlpha = (1 - t2) * 0.78;
        ctx.strokeStyle = burst.secondaryColor;
        ctx.lineWidth = (burst.heavy ? 4 : 2.5) * (1 - t2 * 0.65);
        ctx.beginPath();
        ctx.arc(ox, oy, 10 + ease2 * (burst.heavy ? 205 : 125), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Tertiary outer sonic displacement ripple for heavy combos & heavy powers
      if (burst.heavy) {
        const t3 = Math.max(0, (t - 0.14) / 0.86);
        if (t3 > 0) {
          ctx.globalAlpha = (1 - t3) * 0.44;
          ctx.strokeStyle = burst.color;
          ctx.lineWidth = 2.0 * (1 - t3);
          ctx.beginPath();
          ctx.arc(ox, oy, 24 + t3 * 390, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 3. Screen-space particles
      const dt = 0.016;
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 32 * dt; // gravity
        p.vx *= 0.925;   // drag
        p.vy *= 0.925;
        p.rot += p.rotSpd * dt;

        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t * 1.05);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        if (p.type === 'star') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          for (let j = 0; j < 8; j++) {
            const r = j % 2 === 0 ? p.size * 2.4 : p.size * 0.75;
            const a = (j * Math.PI) / 4;
            if (j === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
        } else if (p.type === 'diamond') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 1.6);
          ctx.lineTo(p.size, 0);
          ctx.lineTo(0, p.size * 1.6);
          ctx.lineTo(-p.size, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.type === 'streak') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.95;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-p.vx * 0.044, -p.vy * 0.044);
          ctx.stroke();
        } else {
          // Ember
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [snap?.lastBurst?.seq, snap?.lastCast?.seq]);

  const handleDismissBossIntro = useCallback(() => {
    engineRef.current?.dismissBossIntro();
  }, []);

  const handleDismissStoryInterlude = useCallback((boon?: InterludeBoon) => {
    engineRef.current?.dismissStoryInterlude(boon);
  }, []);

  const STICK_MAX_RADIUS = 38;

  const updateStickFromPointer = useCallback((clientX: number, clientY: number) => {
    const base = stickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawX = clientX - cx;
    const rawY = clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const deadzone = 6;
    if (dist < deadzone) {
      setStickOffset({ x: rawX, y: rawY });
      engineRef.current?.setVirtualMove(0, 0);
      return;
    }
    const clampedDist = Math.min(STICK_MAX_RADIUS, dist);
    const nx = rawX / dist;
    const ny = rawY / dist;
    setStickOffset({ x: nx * clampedDist, y: ny * clampedDist });
    engineRef.current?.setVirtualMove(nx, ny);
  }, []);

  const handleStickDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (stickPointerIdRef.current !== null) return;
      e.preventDefault();
      stickPointerIdRef.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      updateStickFromPointer(e.clientX, e.clientY);
    },
    [updateStickFromPointer]
  );

  const handleStickMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (stickPointerIdRef.current !== e.pointerId) return;
      e.preventDefault();
      updateStickFromPointer(e.clientX, e.clientY);
    },
    [updateStickFromPointer]
  );

  const handleStickRelease = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    stickPointerIdRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setStickOffset({ x: 0, y: 0 });
    engineRef.current?.setVirtualMove(0, 0);
  }, []);

  const hpPct = snap ? Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100)) : 100;
  const energyPct = snap ? Math.max(0, Math.min(100, (snap.energy / snap.maxEnergy) * 100)) : 60;
  const staminaPct = snap ? Math.max(0, Math.min(100, (snap.stamina / snap.maxStamina) * 100)) : 100;
  const bossPct = snap ? Math.max(0, Math.min(100, (snap.bossHp / snap.bossMaxHp) * 100)) : 100;
  const lowStaminaAttack = Boolean(snap && (snap.exhausted || snap.stamina < 18));
  const lowStaminaDodge = Boolean(snap && (snap.exhausted || snap.stamina < 20));

  return (
    <div
      className="combat-touch-guard min-h-[calc(100vh-55px)] sm:min-h-[calc(100vh-66px)] w-full flex flex-col items-center justify-start sm:justify-center px-2 sm:px-5 py-2 sm:py-3 bg-gradient-to-b from-[#e7dac2] to-[#d9c7a7] select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="w-full max-w-[980px]">
        {/* Compact Top Bar */}
        <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg marble-panel text-[11px] font-bold text-[#241a12] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#9c3f26]" /> Map
          </button>

          <div className="text-center min-w-0 flex-1 px-1">
            <div className="font-display text-xs sm:text-base font-bold text-[#241a12] truncate">
              {chapter.location}
            </div>
            <div className="text-[10px] sm:text-xs font-semibold text-[#7a2d19] truncate tabular-nums">
              {snap?.objectiveText ?? chapter.subtitle}
              {snap && snap.ambrosiaPicked > 0 ? ` · +${snap.ambrosiaPicked}` : ''}
            </div>
          </div>

          <button
            type="button"
            onClick={() => engineRef.current?.toggleWheel()}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-lg bronze-btn text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <CircleDot className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ability Wheel</span>
            <span className="sm:hidden">Wheel</span>
          </button>
        </div>

        {/* Dedicated Compact Vitals Row ABOVE Canvas on Mobile — Zero Overlap! */}
        {snap && (
          <div className="sm:hidden grid grid-cols-2 gap-1.5 mb-1.5">
            <div className="rounded-lg bg-[#faf4e7] border border-[#b59461] px-2 py-1">
              <div className="flex justify-between text-[10px] font-bold tabular-nums text-[#241a12]">
                <span>HP {snap.hp}/{snap.maxHp}</span>
                <span className="text-[#164268]">EN {snap.energy}</span>
              </div>
              <div className="mt-0.5 h-1.5 rounded-full bg-[#241a12]/15 overflow-hidden">
                <div className="h-full bg-[#9c3f26]" style={{ width: `${hpPct}%` }} />
              </div>
              <div className="mt-0.5 h-1 rounded-full bg-[#241a12]/15 overflow-hidden">
                <div className="h-full bg-[#0ea5e9]" style={{ width: `${energyPct}%` }} />
              </div>
              <div className="mt-0.5 h-1 rounded-full bg-[#241a12]/15 overflow-hidden">
                <div
                  className={`h-full transition-colors ${snap.exhausted ? 'bg-[#dc2626]' : staminaPct < 25 ? 'bg-[#d97706]' : 'bg-[#16a34a]'}`}
                  style={{ width: `${staminaPct}%` }}
                />
              </div>
              {snap.exhausted && (
                <div className="mt-0.5 text-[9px] font-bold text-[#dc2626]">Winded</div>
              )}
            </div>
            <div className="rounded-lg bg-[#faf4e7] border border-[#9c3f26] px-2 py-1 flex flex-col justify-center">
              {snap.bossName ? (
                <>
                  <div className="flex justify-between text-[10px] font-bold text-[#241a12] truncate">
                    <span className="truncate">{snap.bossName}</span>
                    {snap.bossStatus && <span className="text-[#9c3f26] ml-1">{snap.bossStatus}</span>}
                  </div>
                  <div className="mt-0.5 h-2 rounded-full bg-[#241a12]/15 overflow-hidden">
                    <div className="h-full bg-[#b91c1c]" style={{ width: `${bossPct}%` }} />
                  </div>
                </>
              ) : (
                <div className="text-[10px] font-bold text-[#4a3728] text-center tabular-nums">
                  {snap.flasks} flasks{snap.shieldActive ? ' · Shield' : ''}
                </div>
              )}
            </div>
            <div className="col-span-2 flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#faf4e7]/95 border border-[#b59461] text-[10px] font-semibold text-[#4a3728] tabular-nums">
              <span>
                Hits <strong className="text-[#241a12] font-bold">{snap.totalComboHits.toLocaleString()}</strong>
              </span>
              <span aria-hidden="true" className="text-[#b59461]">·</span>
              <span>
                Damage <strong className="text-[#9c3f26] font-bold">{snap.totalDamageDealt.toLocaleString()}</strong>
              </span>
              <span aria-hidden="true" className="text-[#b59461]">·</span>
              <span>
                Amphorae <strong className="text-[#b45309] font-bold">{snap.amphoraeSmashed.toLocaleString()}</strong>
              </span>
            </div>
            {snap.storyObjective && (
              <div
                className={`col-span-2 flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border text-[10px] font-semibold tabular-nums ${
                  snap.storyObjective.completed
                    ? 'bg-[#fef9c3]/95 border-[#ca8a04] text-[#713f12]'
                    : 'bg-[#faf4e7]/95 border-[#b59461] text-[#241a12]'
                }`}
              >
                <span className="inline-flex items-center gap-1 min-w-0 truncate">
                  {snap.storyObjective.completed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15803d] shrink-0" />
                  ) : (
                    <Target className="w-3.5 h-3.5 text-[#9c3f26] shrink-0" />
                  )}
                  <span className="truncate">{snap.storyObjective.title}</span>
                </span>
                <span className="font-bold shrink-0">
                  {snap.storyObjective.completed
                    ? `Done (+${snap.storyObjective.rewardAmbrosia})`
                    : `${snap.storyObjective.progress}/${snap.storyObjective.target}`}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Illustrated Sanctuary Canvas */}
        <div
          className={`relative w-full aspect-[960/560] rounded-xl sm:rounded-2xl overflow-hidden border-2 sm:border-4 border-[#6b4310] shadow-xl bg-[#d4c1a0] touch-none ${
            frameShakeMode === 'heavy'
              ? 'combat-frame-shake-heavy'
              : frameShakeMode === 'light'
                ? 'combat-frame-shake-light'
                : ''
          }`}
          onContextMenu={(e) => {
            e.preventDefault();
            engineRef.current?.toggleWheel();
          }}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full block cursor-crosshair touch-none"
            onMouseMove={(e) => engineRef.current?.setAim(e.clientX, e.clientY)}
            onMouseDown={(e) => {
              if (e.button === 0 && !snap?.wheelOpen) {
                engineRef.current?.setAim(e.clientX, e.clientY);
                engineRef.current?.triggerBasicAttack();
              }
            }}
          />

          {/* Synchronized Skill Cast Particle Burst Overlay */}
          <canvas
            ref={castOverlayRef}
            width={960}
            height={560}
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          />

          {/* Desktop/Tablet In-Canvas Vitals */}
          {snap && (
            <div className="hidden sm:block absolute top-2.5 left-2.5 w-48 rounded-xl bg-[#faf4e7]/92 border-2 border-[#b59461] px-3 py-2 shadow pointer-events-none z-10">
              <div className="flex justify-between text-[10px] font-bold tabular-nums text-[#241a12]">
                <span>HP</span>
                <span className="text-[#9c3f26]">{snap.hp}/{snap.maxHp}</span>
              </div>
              <div className="mt-0.5 h-2 rounded-full bg-[#241a12]/15 overflow-hidden">
                <div className="h-full bg-[#9c3f26]" style={{ width: `${hpPct}%` }} />
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] font-bold tabular-nums text-[#164268]">
                <span className="inline-flex items-center gap-0.5"><Zap className="w-3 h-3" /> EN</span>
                <span>{snap.energy}/{snap.maxEnergy}</span>
              </div>
              <div className="mt-0.5 h-1.5 rounded-full bg-[#241a12]/15 overflow-hidden">
                <div className="h-full bg-[#0ea5e9]" style={{ width: `${energyPct}%` }} />
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] font-bold tabular-nums text-[#15803d]">
                <span>{snap.exhausted ? 'WINDED' : 'ST'}</span>
                <span className={snap.exhausted ? 'text-[#dc2626]' : ''}>{snap.stamina}/{snap.maxStamina}</span>
              </div>
              <div className="mt-0.5 h-1.5 rounded-full bg-[#241a12]/15 overflow-hidden">
                <div
                  className={`h-full transition-colors ${snap.exhausted ? 'bg-[#dc2626]' : staminaPct < 25 ? 'bg-[#d97706]' : 'bg-[#16a34a]'}`}
                  style={{ width: `${staminaPct}%` }}
                />
              </div>
              <div className="mt-1 flex items-center gap-2 text-[10px] font-semibold text-[#4a3728] tabular-nums">
                <span className="inline-flex items-center gap-0.5"><Flame className="w-3 h-3 text-[#15803d]" /> {snap.flasks}</span>
                {snap.shieldActive && <span className="inline-flex items-center gap-0.5 text-[#6b21a8]"><Shield className="w-3 h-3" /> Shield</span>}
              </div>
            </div>
          )}

          {snap && snap.bossName && (
            <div className="hidden sm:block absolute top-2.5 right-2.5 w-56 rounded-xl bg-[#faf4e7]/92 border-2 border-[#9c3f26] px-3 py-2 shadow pointer-events-none z-10">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-display font-bold text-[#241a12] truncate">{snap.bossName}</span>
                <span className="text-[10px] font-bold text-[#9c3f26] shrink-0">
                  {snap.bossStatus || (snap.bossImmortal ? 'Immortal' : 'Boss')}
                </span>
              </div>
              {chapter.objective === 'survive' ? (
                <div className="mt-1 text-[11px] font-bold text-[#7a2d19] tabular-nums">
                  Hold out: {Math.ceil(snap.surviveRemaining)}s
                </div>
              ) : (
                <div className="mt-1 h-2.5 rounded-full bg-[#241a12]/15 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#7a2d19] to-[#d97706]" style={{ width: `${bossPct}%` }} />
                </div>
              )}
            </div>
          )}

          {/* Desktop/Tablet Floating Combat Statistics Badge */}
          {snap && !snap.wheelOpen && (
            <div
              aria-label="Combat statistics"
              className="hidden sm:flex items-center gap-3 absolute bottom-2.5 left-2.5 rounded-xl bg-[#faf4e7]/90 backdrop-blur-sm border-2 border-[#b59461] px-3 py-1.5 shadow pointer-events-none z-10"
            >
              <div className="leading-tight">
                <div className="text-[10px] font-semibold text-[#725a45]">Combo Hits</div>
                <div className="text-xs font-bold text-[#241a12] tabular-nums">
                  {snap.totalComboHits.toLocaleString()}
                </div>
              </div>
              <div className="w-px h-6 bg-[#b59461]/45" aria-hidden="true" />
              <div className="leading-tight">
                <div className="text-[10px] font-semibold text-[#725a45]">Damage Dealt</div>
                <div className="text-xs font-bold text-[#9c3f26] tabular-nums">
                  {snap.totalDamageDealt.toLocaleString()}
                </div>
              </div>
              <div className="w-px h-6 bg-[#b59461]/45" aria-hidden="true" />
              <div className="leading-tight">
                <div className="text-[10px] font-semibold text-[#725a45]">Amphorae</div>
                <div className="text-xs font-bold text-[#b45309] tabular-nums">
                  {snap.amphoraeSmashed.toLocaleString()}
                </div>
              </div>
            </div>
          )}

          {/* Desktop/Tablet Story Objective Tracker */}
          {snap?.storyObjective && !snap.wheelOpen && (
            <div
              aria-label="Story objective"
              className={`hidden sm:block absolute bottom-2.5 right-2.5 w-60 rounded-xl backdrop-blur-sm border-2 px-3 py-2 shadow pointer-events-none z-10 ${
                snap.storyObjective.completed
                  ? 'bg-[#fef9c3]/92 border-[#ca8a04]'
                  : 'bg-[#faf4e7]/92 border-[#b59461]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#241a12] min-w-0">
                  {snap.storyObjective.completed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15803d] shrink-0" />
                  ) : (
                    <Target className="w-3.5 h-3.5 text-[#9c3f26] shrink-0" />
                  )}
                  <span className="truncate">{snap.storyObjective.title}</span>
                </span>
                <span className="text-[10px] font-bold tabular-nums text-[#7a2d19] shrink-0">
                  {snap.storyObjective.completed
                    ? 'Done'
                    : `${snap.storyObjective.progress}/${snap.storyObjective.target}`}
                </span>
              </div>
              <p className="mt-0.5 text-[10px] leading-snug text-[#4a3728]">
                {snap.storyObjective.completed
                  ? `Bonus earned: +${snap.storyObjective.rewardAmbrosia} Ambrosia`
                  : snap.storyObjective.shortHint}
              </p>
              <div className="mt-1 h-1 rounded-full bg-[#241a12]/15 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    snap.storyObjective.completed ? 'bg-[#16a34a]' : 'bg-[#d97706]'
                  }`}
                  style={{
                    width: `${Math.min(100, (snap.storyObjective.progress / Math.max(1, snap.storyObjective.target)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {snap?.bannerText && !snap.wheelOpen && (
            <div className="absolute top-3 sm:top-12 left-1/2 -translate-x-1/2 max-w-[88%] sm:max-w-[74%] pointer-events-none z-20 flex flex-col items-center text-center">
              <div className="px-3.5 py-1.5 rounded-lg bg-[#241a12]/90 border border-[#e5b23c] shadow-lg">
                <div className="font-display text-[11px] sm:text-sm font-bold text-[#fef3c7]">
                  {snap.bannerText}
                </div>
                {snap.chronicleText && (
                  <p className="mt-0.5 text-[10px] sm:text-xs font-medium text-[#f3ead8]/90 leading-snug">
                    {snap.chronicleText}
                  </p>
                )}
              </div>
            </div>
          )}

          {castCallout && !snap?.wheelOpen && (
            <div
              key={castCallout.seq}
              className="absolute top-16 sm:top-24 left-1/2 -translate-x-1/2 pointer-events-none z-20"
            >
              <div
                className="cast-callout-pop px-3.5 py-1 rounded-lg bg-[#1c140d]/90 border-2 font-display text-xs sm:text-sm font-bold tracking-wider uppercase text-[#fef3c7] shadow-lg whitespace-nowrap"
                style={{ borderColor: castCallout.color }}
              >
                {castCallout.kind === 'heavy_combo'
                  ? `✦ ${castCallout.label} ✦`
                  : `${castCallout.label}!`}
              </div>
            </div>
          )}

          {snap?.wheelOpen && (
            <AbilityWheel
              abilities={snap.abilities}
              energy={snap.energy}
              maxEnergy={snap.maxEnergy}
              flasks={snap.flasks}
              onSelect={(id) => engineRef.current?.useAbility(id)}
              onClose={() => engineRef.current?.toggleWheel(false)}
            />
          )}
        </div>

        {/* Mobile Ergonomic Virtual Thumbstick + Action Buttons */}
        <div
          className="sm:hidden mt-3 flex items-center justify-between gap-3 px-1 touch-none select-none"
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Pointer-Captured 360-degree Virtual Thumbstick */}
          <div
            ref={stickBaseRef}
            role="application"
            aria-label="Movement thumbstick"
            onPointerDown={handleStickDown}
            onPointerMove={handleStickMove}
            onPointerUp={handleStickRelease}
            onPointerCancel={handleStickRelease}
            onLostPointerCapture={handleStickRelease}
            className="relative w-[132px] h-[132px] rounded-full marble-panel border-2 border-[#b59461] shrink-0 flex items-center justify-center touch-none shadow-inner"
          >
            {/* Subtle Directional Guides */}
            <ArrowUp className="absolute top-2.5 w-3.5 h-3.5 text-[#725a45]/60 pointer-events-none" />
            <ArrowDown className="absolute bottom-2.5 w-3.5 h-3.5 text-[#725a45]/60 pointer-events-none" />
            <ArrowLeft className="absolute left-2.5 w-3.5 h-3.5 text-[#725a45]/60 pointer-events-none" />
            <ArrowRight className="absolute right-2.5 w-3.5 h-3.5 text-[#725a45]/60 pointer-events-none" />

            {/* Movable Thumb Knob */}
            <div
              className="w-14 h-14 rounded-full bg-gradient-to-b from-[#c99224] to-[#9c6314] border-2 border-[#5b370c] shadow-md pointer-events-none will-change-transform"
              style={{
                transform: `translate3d(${stickOffset.x}px, ${stickOffset.y}px, 0)`,
              }}
            />
          </div>

          {/* Right Thumb Combat Cluster */}
          <div className="grid grid-cols-2 gap-2 flex-1 max-w-[196px]">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.triggerBasicAttack();
              }}
              className={`h-14 rounded-xl bronze-btn flex flex-col items-center justify-center text-[11px] font-bold touch-none transition-opacity ${
                lowStaminaAttack ? 'opacity-55' : ''
              }`}
            >
              <Swords className="w-5 h-5" /> {snap?.exhausted ? 'Winded' : 'Attack'}
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.triggerDodge();
              }}
              className={`h-14 rounded-xl marble-panel flex flex-col items-center justify-center text-[11px] font-bold text-[#164268] active:bg-[#bae6fd] touch-none transition-opacity ${
                lowStaminaDodge ? 'opacity-55' : ''
              }`}
            >
              <Wind className="w-5 h-5" /> Dodge
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.toggleWheel();
              }}
              className="h-12 rounded-xl bg-[#164268] text-[#fbf6ec] border-2 border-[#0f2d47] flex items-center justify-center gap-1 text-[11px] font-bold touch-none"
            >
              <CircleDot className="w-4 h-4 text-[#e5b23c]" /> Wheel
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.useAbility('healing_flask');
              }}
              disabled={!snap || snap.flasks <= 0 || snap.hp >= snap.maxHp}
              className="h-12 rounded-xl marble-panel flex items-center justify-center gap-1 text-[11px] font-bold text-[#15803d] disabled:opacity-45 touch-none"
            >
              <Flame className="w-4 h-4" /> {snap?.flasks ?? 0}
            </button>
          </div>
        </div>

        {/* Desktop Compact Action Bar */}
        <div className="hidden sm:flex mt-2.5 items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => engineRef.current?.triggerBasicAttack()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bronze-btn text-xs font-bold cursor-pointer transition-opacity ${
                lowStaminaAttack ? 'opacity-55' : ''
              }`}
            >
              <Swords className="w-3.5 h-3.5" /> {snap?.exhausted ? 'Winded' : 'Attack (Click / J)'}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.triggerDodge()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg marble-panel text-xs font-bold text-[#241a12] cursor-pointer transition-opacity ${
                lowStaminaDodge ? 'opacity-55' : ''
              }`}
            >
              <Wind className="w-3.5 h-3.5 text-[#164268]" /> Dodge (Shift)
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.useAbility('healing_flask')}
              disabled={!snap || snap.flasks <= 0 || snap.hp >= snap.maxHp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg marble-panel text-xs font-bold text-[#15803d] disabled:opacity-50 cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" /> Flask (F)
            </button>
          </div>
          <p className="text-[11px] font-medium text-[#4a3728] truncate">{snap?.hintText ?? chapter.eraTip}</p>
        </div>
      </div>

      {snap?.storyInterlude && (
        <StoryInterludeModal
          key={snap.storyInterlude.id}
          title={snap.storyInterlude.title}
          location={chapter.location}
          lines={snap.storyInterlude.lines}
          hasBossNext={
            Boolean(chapter.boss) &&
            chapter.objective !== 'survive' &&
            (snap.wave ?? 1) >= (snap.totalWaves ?? 2)
          }
          muted={progress.muted}
          onToggleMute={onToggleMute}
          onComplete={handleDismissStoryInterlude}
        />
      )}

      {snap?.bossIntro && (
        <BossIntroOverlay
          key={snap.bossIntro.id}
          chapterId={chapter.id}
          location={chapter.location}
          heroSprite={chapter.hero}
          boss={snap.bossIntro}
          muted={progress.muted}
          onToggleMute={onToggleMute}
          onDismiss={handleDismissBossIntro}
        />
      )}
    </div>
  );
}
