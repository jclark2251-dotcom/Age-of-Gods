import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Play, RotateCcw, Swords, Volume2, VolumeX } from 'lucide-react';
import { getBestiaryArt } from '../game/assets';
import { getBossIntro } from '../game/data/bossIntros';
import type { CharacterSpriteId, DialogueLine } from '../game/types';
import { playVoice, preloadVoiceLines, stopVoice, type VoiceStatus } from '../game/voicePlayer';
import { VectorPortrait } from './VectorPortrait';

interface BossIntroOverlayProps {
  chapterId: string;
  location: string;
  heroSprite: CharacterSpriteId;
  boss: {
    id: number;
    sprite: CharacterSpriteId;
    name: string;
    title: string;
    immortal: boolean;
  };
  muted?: boolean;
  onToggleMute?: () => void;
  onDismiss: () => void;
}

const EMBERS = Array.from({ length: 14 }).map((_, i) => ({
  left: `${(i * 7.3 + 4) % 94}%`,
  size: `${3 + (i % 3) * 2}px`,
  duration: `${4.2 + (i % 5) * 1.1}s`,
  delay: `${-(i * 0.7)}s`,
}));

export function BossIntroOverlay({
  chapterId,
  location,
  heroSprite,
  boss,
  muted = false,
  onToggleMute,
  onDismiss,
}: BossIntroOverlayProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [activeTurn, setActiveTurn] = useState<'boss' | 'hero' | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const cancelledRef = useRef(false);

  const meta = getBossIntro(chapterId, boss.sprite, boss.name, boss.title);
  const bossArt = getBestiaryArt(boss.sprite);
  const hasArt = Boolean(bossArt) && !imgFailed;

  const bossLine = useMemo<DialogueLine>(
    () => ({
      speaker: boss.name,
      sprite: boss.sprite,
      text: meta.quote,
    }),
    [boss.name, boss.sprite, meta.quote]
  );

  const heroLine = useMemo<DialogueLine>(
    () => ({
      speaker: meta.heroReplySpeaker,
      sprite: heroSprite,
      text: meta.heroReply,
    }),
    [meta.heroReplySpeaker, meta.heroReply, heroSprite]
  );

  const handleDismiss = useCallback(() => {
    cancelledRef.current = true;
    stopVoice();
    onDismiss();
  }, [onDismiss]);

  const playSequence = useCallback(
    (startFrom: 'boss' | 'hero' = 'boss', single = false) => {
      if (muted) return;
      cancelledRef.current = false;
      setVoiceError(null);

      const playHero = () => {
        if (cancelledRef.current) return;
        setActiveTurn('hero');
        playVoice(heroLine, {
          onStatus: (status, errorMessage, meta) => {
            if (cancelledRef.current) return;
            setVoiceStatus(status);
            setVoiceError(status === 'error' ? (errorMessage ?? 'Voice unavailable.') : null);
            setVoiceNotice(meta?.notice ?? null);
          },
          onEnded: () => {
            if (cancelledRef.current) return;
            setActiveTurn(null);
          },
        });
      };

      if (startFrom === 'hero') {
        playHero();
        return;
      }

      setActiveTurn('boss');
      playVoice(bossLine, {
        onStatus: (status, errorMessage, meta) => {
          if (cancelledRef.current) return;
          setVoiceStatus(status);
          setVoiceError(status === 'error' ? (errorMessage ?? 'Voice unavailable.') : null);
          setVoiceNotice(meta?.notice ?? null);
        },
        onEnded: () => {
          if (cancelledRef.current || single) {
            if (!cancelledRef.current) setActiveTurn(null);
            return;
          }
          playHero();
        },
      });
    },
    [bossLine, heroLine, muted]
  );

  useEffect(() => {
    if (muted) {
      cancelledRef.current = true;
      stopVoice();
      setActiveTurn(null);
      setVoiceStatus('idle');
      setVoiceError(null);
      setVoiceNotice(null);
      return;
    }

    playSequence('boss', false);
    return () => {
      cancelledRef.current = true;
      stopVoice();
    };
  }, [boss.id, muted, playSequence]);

  useEffect(() => {
    if (!muted) {
      preloadVoiceLines([heroLine]);
    }
  }, [muted, heroLine]);

  useEffect(() => {
    setImgFailed(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        handleDismiss();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => {
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [boss.id, handleDismiss]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${boss.name} enters the battle`}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#140d07] overflow-hidden select-none"
    >
      {/* Top Cinematic Letterbox Bar with Greek Key Border */}
      <div className="boss-letterbox-top relative z-20 shrink-0 bg-[#140d07] pt-2 sm:pt-3">
        <div className="px-4 sm:px-8 pb-2 flex items-center justify-between gap-3 text-[11px] sm:text-xs font-semibold text-[#e7dac2]/85 tracking-wide">
          <span className="font-display text-[#e5b23c] truncate">{location}</span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline">{meta.source}</span>
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute voices' : 'Mute voices'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  muted
                    ? 'border-[#7a6144]/70 bg-[#1a120b]/80 text-[#c8b291] hover:bg-[#2a1d13]'
                    : 'border-[#e5b23c]/80 bg-[#2a1e13]/90 text-[#fde68a] hover:bg-[#3a2a1b]'
                }`}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{muted ? 'Muted' : 'Voices'}</span>
              </button>
            )}
          </div>
        </div>
        <div className="greek-key-strip" />
      </div>

      {/* Main Shaking Splash Stage */}
      <div className="relative flex-1 min-h-0 w-full overflow-hidden boss-splash-shake">
        {hasArt && bossArt ? (
          bossArt.kind === 'splash' ? (
            <img
              src={bossArt.url}
              alt={boss.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`boss-art-zoom absolute inset-0 w-full h-full object-cover ${bossArt.filterClass ?? ''}`}
              style={{ objectPosition: bossArt.objectPosition }}
            />
          ) : (
            <div
              className="boss-art-zoom absolute inset-0 w-full h-full flex items-center justify-center sm:justify-end pr-0 sm:pr-12 md:pr-20 pb-24 sm:pb-0"
              style={{
                background: `radial-gradient(circle at 72% 48%, ${meta.accentHex}55 0%, #24160e 56%, #120b07 100%)`,
              }}
            >
              <svg
                aria-hidden="true"
                className="absolute inset-0 w-full h-full opacity-22 pointer-events-none"
                viewBox="0 0 1200 640"
                preserveAspectRatio="xMidYMid slice"
              >
                <g transform="translate(880, 320)">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <polygon
                      key={i}
                      points="0,0 -48,-760 48,-760"
                      fill={meta.accentHex}
                      transform={`rotate(${(i * 360) / 14})`}
                    />
                  ))}
                </g>
              </svg>
              <div className="relative z-10 w-[240px] sm:w-[320px] md:w-[380px] aspect-[3/4] max-h-[68vh] rounded-2xl overflow-hidden border-2 border-[#e5b23c] shadow-[0_20px_50px_rgba(0,0,0,0.85)]">
                <img
                  src={bossArt.url}
                  alt={boss.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: bossArt.objectPosition }}
                />
              </div>
            </div>
          )
        ) : (
          <div
            className="boss-art-zoom absolute inset-0 w-full h-full flex items-center justify-end pr-4 sm:pr-20"
            style={{
              background: `radial-gradient(circle at 75% 48%, ${meta.accentHex}55 0%, #24160e 52%, #120b07 100%)`,
            }}
          >
            {/* Radiant Greek sunburst rays */}
            <svg
              aria-hidden="true"
              className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
              viewBox="0 0 1200 640"
              preserveAspectRatio="xMidYMid slice"
            >
              <g transform="translate(880, 320)">
                {Array.from({ length: 14 }).map((_, i) => (
                  <polygon
                    key={i}
                    points="0,0 -48,-760 48,-760"
                    fill={meta.accentHex}
                    transform={`rotate(${(i * 360) / 14})`}
                  />
                ))}
              </g>
            </svg>
            <div className="relative z-10 w-[200px] sm:w-[320px] md:w-[380px] aspect-square drop-shadow-[0_18px_36px_rgba(0,0,0,0.72)]">
              <VectorPortrait
                sprite={boss.sprite}
                size={380}
                bg="transparent"
                animate
                className="border-0 rounded-none"
              />
            </div>
          </div>
        )}

        {/* Drifting ambient embers */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {EMBERS.map((em, i) => (
            <span
              key={i}
              className="boss-ember absolute bottom-0 rounded-full"
              style={{
                left: em.left,
                width: em.size,
                height: em.size,
                backgroundColor: meta.accentHex,
                animationDuration: em.duration,
                animationDelay: em.delay,
              }}
            />
          ))}
        </div>

        {/* Measured Contrast Scrim for Left-Aligned Dialogue Banner (keeps right-side monster crisp & bright) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#140d07]/92 via-[#140d07]/38 to-transparent sm:bg-gradient-to-r sm:from-[#140d07]/92 sm:via-[#140d07]/42 sm:to-transparent"
        />

        {/* Subtle accent flash rim on impact */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 90px ${meta.accentHex}44`,
          }}
        />

        {/* Boss Nameplate & Dialogue Banner */}
        <div className="relative z-10 h-full max-w-[1160px] mx-auto px-4 sm:px-10 py-5 sm:py-10 flex flex-col justify-end sm:justify-center">
          <div className="max-w-lg">
            {/* Unboxed kicker metadata */}
            <div className="boss-banner-slide text-xs sm:text-sm font-semibold text-[#f3ead8]/90 tracking-wide mb-1.5">
              <span style={{ color: meta.accentHex }}>
                {boss.immortal ? 'Immortal Foe' : meta.legendary ? 'Legendary Encounter' : 'Boss Battle'}
              </span>
              <span className="mx-2 text-[#e5b23c]/70" aria-hidden="true">·</span>
              <span>{meta.epithet}</span>
            </div>

            {/* Monumental slammed boss name */}
            <h2
              className="boss-title-slam font-display font-bold text-[#fbf6ec] leading-[1.02] tracking-tight"
              style={{
                fontSize: 'clamp(2.2rem, 7vw, 4.4rem)',
                textShadow: `0 4px 0 #241a12, 0 10px 26px rgba(0,0,0,0.8), 0 0 28px ${meta.accentHex}66`,
              }}
            >
              {boss.name}
            </h2>

            {/* Dialogue banner slab */}
            <div
              className="boss-banner-slide mt-3 sm:mt-4 rounded-xl px-4 sm:px-5 py-3 sm:py-4 border-2 shadow-2xl"
              style={{
                background: meta.bannerBg,
                borderColor: meta.accentHex,
              }}
            >
              <button
                type="button"
                disabled={muted}
                onClick={() => playSequence('boss', true)}
                className={`w-full text-left flex items-start justify-between gap-2 rounded-lg transition-opacity ${
                  muted ? 'cursor-default' : 'cursor-pointer hover:opacity-100'
                } ${!muted && activeTurn === 'hero' ? 'opacity-75' : 'opacity-100'}`}
                aria-label={`Replay ${boss.name} line`}
              >
                <p className="text-sm sm:text-base font-medium italic text-[#fbf6ec] leading-snug">
                  “{meta.quote}”
                </p>
                {!muted && (
                  <span className="shrink-0 mt-0.5 inline-flex items-center justify-center w-5 h-5 text-[#fde68a]">
                    {activeTurn === 'boss' && voiceStatus === 'loading' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : activeTurn === 'boss' && voiceStatus === 'playing' ? (
                      <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
                        <span className="voice-bar w-[2px] h-3 rounded-full bg-[#fde68a]" style={{ animationDelay: '0ms' }} />
                        <span className="voice-bar w-[2px] h-3 rounded-full bg-[#fde68a]" style={{ animationDelay: '160ms' }} />
                        <span className="voice-bar w-[2px] h-3 rounded-full bg-[#fde68a]" style={{ animationDelay: '320ms' }} />
                      </span>
                    ) : activeTurn === 'boss' && voiceStatus === 'blocked' ? (
                      <Play className="w-3 h-3 fill-current" />
                    ) : activeTurn === 'boss' && voiceStatus === 'error' ? (
                      <RotateCcw className="w-3 h-3 text-[#fca5a5]" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 opacity-60" />
                    )}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={muted}
                onClick={() => playSequence('hero', true)}
                className={`mt-2.5 pt-2.5 border-t border-[#fbf6ec]/15 w-full text-left flex items-start justify-between gap-2 text-xs sm:text-sm text-[#f3ead8]/90 leading-snug transition-opacity ${
                  muted ? 'cursor-default' : 'cursor-pointer hover:opacity-100'
                } ${!muted && activeTurn === 'boss' ? 'opacity-75' : 'opacity-100'}`}
                aria-label={`Replay ${meta.heroReplySpeaker} reply`}
              >
                <span>
                  <span className="font-display font-bold text-[#e5b23c] mr-1.5">
                    {meta.heroReplySpeaker}:
                  </span>
                  <span>“{meta.heroReply}”</span>
                </span>
                {!muted && (
                  <span className="shrink-0 mt-0.5 inline-flex items-center justify-center w-5 h-5 text-[#fde68a]">
                    {activeTurn === 'hero' && voiceStatus === 'loading' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : activeTurn === 'hero' && voiceStatus === 'playing' ? (
                      <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
                        <span className="voice-bar w-[2px] h-3 rounded-full bg-[#fde68a]" style={{ animationDelay: '0ms' }} />
                        <span className="voice-bar w-[2px] h-3 rounded-full bg-[#fde68a]" style={{ animationDelay: '160ms' }} />
                        <span className="voice-bar w-[2px] h-3 rounded-full bg-[#fde68a]" style={{ animationDelay: '320ms' }} />
                      </span>
                    ) : activeTurn === 'hero' && voiceStatus === 'blocked' ? (
                      <Play className="w-3 h-3 fill-current" />
                    ) : activeTurn === 'hero' && voiceStatus === 'error' ? (
                      <RotateCcw className="w-3 h-3 text-[#fca5a5]" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 opacity-60" />
                    )}
                  </span>
                )}
              </button>

              {!muted && voiceStatus === 'error' && voiceError && (
                <p className="mt-2 text-[11px] font-medium text-[#fca5a5]" role="status">
                  {voiceError}
                </p>
              )}
              {!muted && voiceStatus !== 'error' && voiceNotice && (
                <p className="mt-2 text-[10px] sm:text-[11px] font-medium text-[#e7dac2]/75" role="status">
                  {voiceNotice}
                </p>
              )}
            </div>

            {/* Primary Fight Button — Stays on screen until clicked */}
            <div className="boss-banner-slide mt-4 sm:mt-5 flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={handleDismiss}
                className="boss-cta-pulse inline-flex items-center gap-2 px-6 py-2.5 sm:py-3 rounded-lg bronze-btn text-sm sm:text-base font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Swords className="w-4 h-4 sm:w-5 sm:h-5" /> Fight!
              </button>
              <span className="text-[11px] sm:text-xs font-medium text-[#e7dac2]/80">
                Press Fight! or Enter to begin
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Cinematic Letterbox Bar */}
      <div className="boss-letterbox-bottom relative z-20 shrink-0 bg-[#140d07] pb-2 sm:pb-3">
        <div className="greek-key-strip" />
      </div>
    </div>
  );
}
