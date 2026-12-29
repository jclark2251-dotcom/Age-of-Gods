import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { ART_ASSETS, getCharacterArt, type StorySceneMood } from '../game/assets';
import type { CharacterSpriteId, DialogueLine } from '../game/types';
import { playVoice, preloadVoiceLines, stopVoice, type VoiceStatus } from '../game/voicePlayer';
import { VectorPortrait } from './VectorPortrait';

interface DialogueOverlayProps {
  title: string;
  subtitle: string;
  lines: DialogueLine[];
  bgImage?: string;
  mood?: StorySceneMood;
  actionLabel: string;
  muted?: boolean;
  onToggleMute?: () => void;
  onComplete: () => void;
}

interface StageActor {
  speaker: string;
  title?: string;
  sprite: CharacterSpriteId;
  bgTone?: string;
  side: 'left' | 'right';
}

const DEFAULT_MOOD: StorySceneMood = {
  moteColor: 'rgba(253, 230, 138, 0.8)',
  haloColor: 'rgba(229, 178, 60, 0.42)',
  mistTint: 'rgba(36, 26, 18, 0.35)',
  scrimTint: 'rgba(18, 12, 7, 0.28)',
  fallbackGradient: 'linear-gradient(180deg, #1b365d 0%, #2a1f16 100%)',
  moteKind: 'mote',
};

const MOTES = Array.from({ length: 18 }).map((_, i) => ({
  left: `${(i * 5.7 + 3) % 94}%`,
  size: `${2.5 + (i % 4) * 1.4}px`,
  duration: `${6.2 + (i % 5) * 1.9}s`,
  delay: `${-(i * 0.9)}s`,
}));

const STARS = Array.from({ length: 24 }).map((_, i) => ({
  left: `${(i * 17.3 + 5) % 96}%`,
  top: `${(i * 11.7 + 6) % 58}%`,
  size: `${1.8 + (i % 3) * 1.1}px`,
  duration: `${2.6 + (i % 4) * 1.1}s`,
  delay: `${-(i * 0.55)}s`,
}));

// Assign each unique speaker to alternate left/right so conversations feel cinematic
function computeStageSides(lines: DialogueLine[]): Record<string, 'left' | 'right'> {
  const map: Record<string, 'left' | 'right'> = {};
  let nextSide: 'left' | 'right' = 'left';
  for (const line of lines) {
    if (!map[line.speaker]) {
      map[line.speaker] = nextSide;
      nextSide = nextSide === 'left' ? 'right' : 'left';
    }
  }
  return map;
}

interface StagePortraitProps {
  actor: StageActor;
  isActive: boolean;
  isSpeaking?: boolean;
  moodHalo: string;
}

function StagePortrait({ actor, isActive, isSpeaking = false, moodHalo }: StagePortraitProps) {
  const art = getCharacterArt(actor.sprite);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [actor.sprite]);

  const accent = actor.bgTone ?? '#c99224';
  const showIllustrated = Boolean(art && !imgFailed);
  const shouldFlip =
    showIllustrated && art
      ? (actor.side === 'right' && art.facesRightByDefault) ||
        (actor.side === 'left' && !art.facesRightByDefault)
      : actor.side === 'right';

  return (
    <div
      className={`relative flex flex-col items-center justify-end ${
        isActive ? 'z-20' : 'z-10'
      }`}
    >
      {/* Breathing spotlight halo behind the active speaker */}
      {isActive && (
        <div
          aria-hidden="true"
          className="scene-spotlight-breathe absolute -inset-6 sm:-inset-10 rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${moodHalo} 0%, ${accent}45 38%, transparent 72%)`,
          }}
        />
      )}

      {/* Graphic-novel bronze-rimmed character portrait frame (cohesive for all heroes & bosses) */}
      <div
        className={`relative overflow-hidden rounded-t-2xl border-2 border-b-0 transition-all duration-500 ${
          isActive
            ? isSpeaking
              ? 'w-[162px] sm:w-[228px] md:w-[262px] lg:w-[286px] aspect-[3/4] max-h-[42dvh] sm:max-h-[54dvh] border-[#fef08a] shadow-[0_18px_46px_rgba(0,0,0,0.85),0_0_38px_rgba(253,230,138,0.45)]'
              : 'w-[162px] sm:w-[228px] md:w-[262px] lg:w-[286px] aspect-[3/4] max-h-[42dvh] sm:max-h-[54dvh] border-[#e5b23c] shadow-[0_18px_46px_rgba(0,0,0,0.82),0_0_28px_rgba(229,178,60,0.28)]'
            : 'w-[126px] sm:w-[186px] md:w-[216px] lg:w-[238px] aspect-[3/4] max-h-[34dvh] sm:max-h-[44dvh] border-[#b59461]/55 shadow-[0_12px_28px_rgba(0,0,0,0.65)] opacity-60 brightness-70 saturate-[0.7]'
        }`}
        style={{
          background: `radial-gradient(circle at 50% 38%, ${accent}cc 0%, #1c130c 72%, #0e0906 100%)`,
        }}
      >
        {showIllustrated && art ? (
          <img
            src={art.url}
            alt={actor.speaker}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`absolute inset-0 w-full h-full object-cover ${
              isActive ? 'portrait-art-breathe' : ''
            } ${shouldFlip ? 'scale-x-[-1]' : ''} ${art.filterClass ?? ''}`}
            style={{ objectPosition: art.objectPosition }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
            {/* Classical sunburst backing behind secondary characters */}
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-28"
              style={{
                background: `repeating-conic-gradient(from 0deg at 50% 48%, ${accent} 0deg 14deg, transparent 14deg 30deg)`,
              }}
            />
            <div className="relative flex items-center justify-center w-full h-full pt-3">
              <VectorPortrait
                sprite={actor.sprite}
                size={260}
                bg="transparent"
                animate={isActive}
                flip={shouldFlip}
                responsive
                className="border-0 rounded-none w-[94%] h-auto drop-shadow-[0_12px_20px_rgba(0,0,0,0.65)]"
              />
            </div>
          </div>
        )}

        {/* Inner rim highlight + smooth lower edge fade into dialogue plaque */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(253,230,138,0.14) 0%, transparent 18%, transparent 66%, rgba(16,11,7,0.88) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none rounded-t-[14px] ring-1 ring-inset ring-[#fef08a]/20"
        />

        {/* Subtle gold corner brackets for active speaker */}
        {isActive && (
          <>
            <span
              aria-hidden="true"
              className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#fef08a]/85 rounded-tl-sm pointer-events-none"
            />
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#fef08a]/85 rounded-tr-sm pointer-events-none"
            />
          </>
        )}
      </div>
    </div>
  );
}

export function DialogueOverlay({
  title,
  subtitle,
  lines,
  bgImage,
  mood = DEFAULT_MOOD,
  actionLabel,
  muted = false,
  onToggleMute,
  onComplete,
}: DialogueOverlayProps) {
  const [index, setIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);
  const [bgFailed, setBgFailed] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const current = lines[index];

  const prefersReduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const sideMap = useMemo(() => computeStageSides(lines), [lines]);

  // Reset scene index and image fallback when a new chapter opens
  useEffect(() => {
    setIndex(0);
    setBgFailed(false);
  }, [lines, bgImage]);

  // Smooth typewriter text reveal per dialogue line
  useEffect(() => {
    if (!current) return;
    if (prefersReduced) {
      setVisibleChars(current.text.length);
      return;
    }
    setVisibleChars(0);
    const total = current.text.length;
    const stepMs = 16;
    const stepChars = Math.max(2, Math.ceil(total / 52));
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev + stepChars >= total) {
          window.clearInterval(timer);
          return total;
        }
        return prev + stepChars;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [index, current, prefersReduced]);

  const finishScene = useCallback(() => {
    stopVoice();
    onComplete();
  }, [onComplete]);

  const replayCurrentVoice = useCallback(() => {
    if (!current || muted) return;
    setVoiceError(null);
    playVoice(current, {
      onStatus: (status, errorMessage, meta) => {
        setVoiceStatus(status);
        setVoiceError(status === 'error' ? (errorMessage ?? 'Voice unavailable.') : null);
        setVoiceNotice(meta?.notice ?? null);
      },
    });
  }, [current, muted]);

  // Auto-play the active character's distinct voice (without blindly prefetching extra lines).
  useEffect(() => {
    if (!current || muted) {
      stopVoice();
      setVoiceStatus('idle');
      setVoiceError(null);
      setVoiceNotice(null);
      return;
    }

    setVoiceError(null);
    playVoice(current, {
      onStatus: (status, errorMessage, meta) => {
        setVoiceStatus(status);
        setVoiceError(status === 'error' ? (errorMessage ?? 'Voice unavailable.') : null);
        setVoiceNotice(meta?.notice ?? null);
      },
    });

    return () => {
      stopVoice();
    };
  }, [current, muted]);

  // Preload the next couple of lines so advancing dialogue feels instantaneous.
  useEffect(() => {
    if (muted) return;
    const upcoming = lines.slice(index + 1, index + 3);
    if (upcoming.length > 0) {
      preloadVoiceLines(upcoming);
    }
  }, [lines, index, muted]);

  const isTyping = current ? visibleChars < current.text.length : false;
  const isLast = index === lines.length - 1;
  const isFirst = index === 0;
  const isSpeaking = !muted && voiceStatus === 'playing';

  // Determine the active speaker and the most recent different speaker for dual-character staging
  const { activeActor, companionActor } = useMemo<{
    activeActor: StageActor | null;
    companionActor: StageActor | null;
  }>(() => {
    if (!current) return { activeActor: null, companionActor: null };
    const activeSide = sideMap[current.speaker] ?? 'left';
    const active: StageActor = {
      speaker: current.speaker,
      title: current.title,
      sprite: current.sprite,
      bgTone: current.bgTone,
      side: activeSide,
    };

    let companion: StageActor | null = null;
    for (let i = index - 1; i >= 0; i--) {
      const candidate = lines[i];
      if (candidate.speaker !== current.speaker) {
        const candidateSide =
          sideMap[candidate.speaker] ?? (activeSide === 'left' ? 'right' : 'left');
        companion = {
          speaker: candidate.speaker,
          title: candidate.title,
          sprite: candidate.sprite,
          bgTone: candidate.bgTone,
          side:
            candidateSide === activeSide
              ? activeSide === 'left'
                ? 'right'
                : 'left'
              : candidateSide,
        };
        break;
      }
    }

    return { activeActor: active, companionActor: companion };
  }, [current, index, lines, sideMap]);

  const advance = () => {
    if (!current) {
      finishScene();
      return;
    }
    if (isTyping) {
      setVisibleChars(current.text.length);
      return;
    }
    if (isLast) {
      finishScene();
    } else {
      setIndex((i) => i + 1);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (!current) {
          finishScene();
          return;
        }
        if (visibleChars < current.text.length) {
          setVisibleChars(current.text.length);
        } else if (index + 1 >= lines.length) {
          finishScene();
        } else {
          setIndex((i) => i + 1);
        }
      } else if (e.code === 'ArrowLeft') {
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.code === 'Escape') {
        finishScene();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, lines.length, finishScene, current, visibleChars]);

  if (!current || !activeActor) {
    finishScene();
    return null;
  }

  const backdrop = bgImage || ART_ASSETS.heroTemple;
  const pct = Math.round(((index + 1) / lines.length) * 100);
  const shownText = current.text.slice(0, visibleChars);
  const hasCompanion = Boolean(companionActor);

  return (
    <div
      className="fixed inset-0 z-50 h-[100dvh] w-screen flex flex-col justify-between bg-[#100b07] overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} story scene`}
    >
      {/* Full-Bleed Animated Illustrated Backdrop */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ background: mood.fallbackGradient }}
        aria-hidden="true"
      >
        {!bgFailed && (
          <img
            key={backdrop}
            src={backdrop}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="scene-bg-drift absolute inset-0 w-full h-full object-cover object-center"
          />
        )}

        {/* Mood Tint + Cinema Contrast Vignette */}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, rgba(16,11,7,0.7) 0%, ${mood.scrimTint} 30%, ${mood.scrimTint} 58%, rgba(16,11,7,0.94) 100%)`,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, transparent 34%, rgba(12,8,5,0.66) 100%)',
          }}
        />

        {/* Diagonal Sunbeams for Crete / Nemea / Aegean / Colchis */}
        {mood.hasSunrays && (
          <div className="absolute -top-24 left-[12%] w-[65%] h-[115%] pointer-events-none">
            <div
              className="scene-sunbeam-sway w-full h-full"
              style={{
                background:
                  'linear-gradient(105deg, rgba(254,240,138,0) 0%, rgba(254,240,138,0.22) 22%, rgba(254,240,138,0) 40%, rgba(254,240,138,0.16) 62%, rgba(254,240,138,0) 80%)',
                filter: 'blur(10px)',
              }}
            />
          </div>
        )}

        {/* Storm Sky Lightning Flash for Othrys / Thessaly / Typhon */}
        {mood.hasLightning && (
          <div
            className="scene-lightning-pulse absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 52% 18%, rgba(255,247,209,0.9) 0%, rgba(251,191,36,0.35) 38%, rgba(251,146,60,0) 75%)',
            }}
          />
        )}

        {/* Twinkling Starfield for Chaos & First Sky */}
        {mood.hasStars && (
          <div className="absolute inset-0 pointer-events-none">
            {STARS.map((s, i) => (
              <span
                key={i}
                className="scene-star-twinkle absolute rounded-full bg-[#fef3c7]"
                style={{
                  left: s.left,
                  top: s.top,
                  width: s.size,
                  height: s.size,
                  boxShadow: '0 0 8px rgba(253,230,138,0.85)',
                  animationDuration: s.duration,
                  animationDelay: s.delay,
                }}
              />
            ))}
          </div>
        )}

        {/* Rolling Horizon Mist Layer */}
        <div
          className="scene-mist-drift absolute -inset-x-[12%] bottom-[12%] h-[42%] pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at 50% 80%, ${mood.mistTint} 0%, transparent 72%)`,
          }}
        />

        {/* Ambient Theme-Tinted Drifting Motes / Embers */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {MOTES.map((m, i) => (
            <span
              key={i}
              className="dialogue-mote absolute bottom-0 rounded-full"
              style={{
                left: m.left,
                width: m.size,
                height: m.size,
                backgroundColor: mood.moteColor,
                boxShadow:
                  mood.moteKind === 'ember'
                    ? `0 0 10px ${mood.moteColor}`
                    : `0 0 6px ${mood.moteColor}`,
                animationDuration: m.duration,
                animationDelay: m.delay,
              }}
            />
          ))}
        </div>
      </div>

      {/* Top Obsidian Cinema Letterbox Bar */}
      <header className="boss-letterbox-top relative z-20 shrink-0 bg-[#120c07]/90 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-[54px] sm:h-[62px] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-bold tracking-wide text-[#fde68a] truncate">
              {subtitle}
            </p>
            <h2 className="font-display text-base sm:text-2xl font-bold text-[#fbf6ec] leading-tight truncate drop-shadow">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <span className="hidden sm:inline-block text-xs font-bold text-[#e7dac2]/85 tabular-nums">
              Scene {index + 1} / {lines.length}
            </span>
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute voices' : 'Mute voices'}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  muted
                    ? 'border-[#7a6144]/70 bg-[#1a120b]/80 text-[#c8b291] hover:bg-[#2a1d13]'
                    : 'border-[#e5b23c]/80 bg-[#2a1e13]/90 text-[#fde68a] hover:bg-[#3a2a1b]'
                }`}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{muted ? 'Muted' : 'Voices'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={finishScene}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#b59461]/70 bg-[#241a12]/80 hover:bg-[#362619] text-xs font-bold text-[#fef3c7] transition-colors whitespace-nowrap cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Skip
            </button>
          </div>
        </div>
        <div className="greek-key-strip" aria-hidden="true" />
      </header>

      {/* Center-to-Bottom Animated Illustrated Character Stage */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-end">
        <div className="relative w-full max-w-4xl mx-auto flex-1 min-h-0 px-3 sm:px-6 flex items-end pt-3">
          <div
            className={`relative w-full flex items-end ${
              hasCompanion ? 'justify-between sm:justify-between gap-3' : 'justify-center'
            }`}
          >
            {/* Left Slot */}
            {activeActor.side === 'left' ? (
              <div
                key={`left-active-${activeActor.sprite}-${index}`}
                className="scene-stage-enter-left -mb-1"
              >
                <StagePortrait actor={activeActor} isActive isSpeaking={isSpeaking} moodHalo={mood.haloColor} />
              </div>
            ) : companionActor ? (
              <div key={`left-comp-${companionActor.sprite}`} className="-mb-1">
                <StagePortrait actor={companionActor} isActive={false} moodHalo={mood.haloColor} />
              </div>
            ) : (
              <div className="hidden sm:block" />
            )}

            {/* Right Slot */}
            {activeActor.side === 'right' ? (
              <div
                key={`right-active-${activeActor.sprite}-${index}`}
                className="scene-stage-enter-right -mb-1"
              >
                <StagePortrait actor={activeActor} isActive isSpeaking={isSpeaking} moodHalo={mood.haloColor} />
              </div>
            ) : companionActor ? (
              <div key={`right-comp-${companionActor.sprite}`} className="-mb-1">
                <StagePortrait actor={companionActor} isActive={false} moodHalo={mood.haloColor} />
              </div>
            ) : (
              <div className="hidden sm:block" />
            )}
          </div>
        </div>

        {/* Bottom Cinematic Dialogue Plaque */}
        <div className="boss-letterbox-bottom relative z-30 shrink-0 px-3 sm:px-6 pb-3 sm:pb-5">
          <div
            onClick={() => isTyping && setVisibleChars(current.text.length)}
            className={`scene-box-rise relative w-full max-w-4xl mx-auto rounded-xl sm:rounded-2xl overflow-hidden border-2 border-[#c99224] bg-[#16100a]/92 backdrop-blur-md shadow-[0_16px_48px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(253,230,138,0.28)] ${
              isTyping ? 'cursor-pointer' : ''
            }`}
          >
            {/* Slim Bronze-Gold Progress Bar */}
            <div className="h-[3px] w-full bg-[#3a2a1c]">
              <div
                className="h-full bg-gradient-to-r from-[#9c3f26] via-[#e5b23c] to-[#fef08a] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="p-3.5 sm:p-5">
              {/* Speaker Nameplate Row */}
              <div key={`line-${index}`} className="dialogue-line-in flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-[#c99224]/30 pb-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-display text-base sm:text-xl font-bold text-[#fde68a] tracking-wide">
                      {current.speaker}
                    </span>
                    {current.title && (
                      <>
                        <span className="text-[#a0896b]" aria-hidden="true">·</span>
                        <span className="text-[11px] sm:text-xs font-semibold text-[#e7dac2]/85">
                          {current.title}
                        </span>
                      </>
                    )}
                    {!muted && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          replayCurrentVoice();
                        }}
                        title={
                          voiceError ??
                          (voiceStatus === 'blocked'
                            ? 'Tap to play character voice'
                            : voiceStatus === 'playing'
                            ? 'Replay character voice'
                            : 'Play character voice')
                        }
                        aria-label={
                          voiceStatus === 'blocked'
                            ? 'Play character voice'
                            : voiceStatus === 'error'
                            ? 'Retry character voice'
                            : 'Replay character voice'
                        }
                        className={`ml-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                          voiceStatus === 'playing'
                            ? 'text-[#fef08a] bg-[#e5b23c]/20 border border-[#e5b23c]/50'
                            : voiceStatus === 'blocked'
                            ? 'text-[#fef3c7] bg-[#9c3f26]/75 border border-[#e5b23c]/70 hover:bg-[#9c3f26]'
                            : voiceStatus === 'error'
                            ? 'text-[#fecaca] bg-[#7f1d1d]/65 border border-[#f87171]/55 hover:bg-[#7f1d1d]'
                            : 'text-[#e7dac2]/80 hover:text-[#fde68a] hover:bg-[#2a1f16]'
                        }`}
                      >
                        {voiceStatus === 'loading' ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Voice…</span>
                          </>
                        ) : voiceStatus === 'playing' ? (
                          <span className="inline-flex items-end gap-[2px] h-3 px-0.5" aria-hidden="true">
                            <span className="voice-bar w-[2px] h-3 rounded-full bg-[#fde68a]" style={{ animationDelay: '0ms' }} />
                            <span className="voice-bar w-[2px] h-3 rounded-full bg-[#fde68a]" style={{ animationDelay: '160ms' }} />
                            <span className="voice-bar w-[2px] h-3 rounded-full bg-[#fde68a]" style={{ animationDelay: '320ms' }} />
                          </span>
                        ) : voiceStatus === 'blocked' ? (
                          <>
                            <Play className="w-2.5 h-2.5 fill-current" />
                            <span>Play Voice</span>
                          </>
                        ) : voiceStatus === 'error' ? (
                          <>
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>Retry Voice</span>
                          </>
                        ) : (
                          <Volume2 className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                  {current.source && (
                    <span className="text-[10px] sm:text-[11px] font-medium text-[#c8b291] italic">
                      {current.source}
                    </span>
                  )}
                </div>
                {!muted && voiceStatus === 'error' && voiceError && (
                  <p className="text-[11px] font-medium text-[#fca5a5]" role="status">
                    {voiceError}
                  </p>
                )}
                {!muted && voiceStatus !== 'error' && voiceNotice && (
                  <p className="text-[10px] sm:text-[11px] font-medium text-[#e7dac2]/75" role="status">
                    {voiceNotice}
                  </p>
                )}

                {/* Spoken Dialogue Prose with Typewriter Cursor */}
                <p className="mt-1 min-h-[3.75em] sm:min-h-[3.6em] text-[13.5px] sm:text-[16px] leading-relaxed text-[#fbf6ec] font-medium">
                  {shownText}
                  {isTyping && (
                    <span
                      aria-hidden="true"
                      className="scene-cursor-blink inline-block w-[2px] h-[1em] ml-0.5 align-middle bg-[#e5b23c]"
                    />
                  )}
                </p>
              </div>

              {/* Navigation Controls */}
              <div className="mt-3 sm:mt-3.5 pt-2.5 sm:pt-3 border-t border-[#c99224]/25 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <button
                    type="button"
                    disabled={isFirst}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIndex((i) => Math.max(0, i - 1));
                    }}
                    className="p-2 rounded-lg bg-[#2a1f16] hover:bg-[#3a2b1e] text-[#fde68a] border border-[#b59461]/55 disabled:opacity-35 transition-colors cursor-pointer shrink-0"
                    aria-label="Previous line"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {/* Visual Story Progress Pips */}
                  <div className="hidden sm:flex items-center gap-1 overflow-hidden" aria-hidden="true">
                    {lines.map((_, i) => (
                      <span
                        key={i}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          i === index
                            ? 'w-5 bg-[#e5b23c]'
                            : i < index
                            ? 'w-1.5 bg-[#b59461]/80'
                            : 'w-1.5 bg-[#4a3728]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="sm:hidden text-xs font-semibold text-[#e7dac2]/85 tabular-nums">
                    {index + 1} / {lines.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    advance();
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-lg bronze-btn text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    !isTyping && isLast ? 'boss-cta-pulse' : ''
                  }`}
                >
                  {isTyping ? 'Reveal' : isLast ? actionLabel : 'Next'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Greek Key Letterbox Trim */}
      <div className="relative z-30 shrink-0 bg-[#120c07]">
        <div className="greek-key-strip" aria-hidden="true" />
      </div>
    </div>
  );
}
