import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Loader2,
  Play,
  RotateCcw,
  ScrollText,
  SkipForward,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getCharacterArt } from '../game/assets';
import type {
  CharacterSpriteId,
  DialogueBranchOption,
  DialogueLine,
  InterludeBoon,
} from '../game/types';
import { playVoice, preloadVoiceLines, stopVoice, type VoiceStatus } from '../game/voicePlayer';
import { VectorPortrait } from './VectorPortrait';

interface StoryInterludeModalProps {
  title: string;
  location: string;
  lines: DialogueLine[];
  hasBossNext: boolean;
  muted?: boolean;
  onToggleMute?: () => void;
  onComplete: (boon?: InterludeBoon) => void;
}

interface StageSpeaker {
  speaker: string;
  title?: string;
  sprite: CharacterSpriteId;
  bgTone?: string;
  side: 'left' | 'right';
}

function InterludeStagePortrait({
  actor,
  isActive,
  isSpeaking,
}: {
  actor: StageSpeaker;
  isActive: boolean;
  isSpeaking: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [actor.sprite]);

  const art = getCharacterArt(actor.sprite);
  const showArt = Boolean(art && !imgFailed);
  const accent = actor.bgTone ?? '#c99224';
  const shouldFlip =
    showArt && art
      ? (actor.side === 'right' && art.facesRightByDefault) ||
        (actor.side === 'left' && !art.facesRightByDefault)
      : actor.side === 'right';

  return (
    <div
      className={`flex flex-col items-center transition-all duration-300 ${
        isActive ? 'opacity-100 scale-100' : 'opacity-65 scale-[0.9] brightness-75 saturate-75'
      }`}
    >
      <div
        className={`relative w-[96px] sm:w-[136px] aspect-[3/4] rounded-xl overflow-hidden border-2 shadow-lg transition-all duration-300 ${
          isActive
            ? isSpeaking
              ? 'border-[#fef08a] shadow-[0_10px_28px_rgba(0,0,0,0.65),0_0_22px_rgba(253,230,138,0.45)]'
              : 'border-[#e5b23c] shadow-[0_10px_28px_rgba(0,0,0,0.6)]'
            : 'border-[#b59461]/55'
        }`}
        style={{
          background: `radial-gradient(circle at 50% 38%, ${accent}b8 0%, #1c130c 82%)`,
        }}
      >
        {showArt && art ? (
          <img
            src={art.url}
            alt={actor.speaker}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover ${shouldFlip ? 'scale-x-[-1]' : ''} ${art.filterClass ?? ''}`}
            style={{ objectPosition: art.objectPosition }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-1.5">
            <VectorPortrait
              sprite={actor.sprite}
              size={140}
              bg="transparent"
              animate={isActive}
              flip={shouldFlip}
              responsive
              className="border-0 rounded-none w-full h-auto"
            />
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#140d07]/90 to-transparent pointer-events-none"
        />
        <div className="absolute inset-x-1.5 bottom-1 text-center pointer-events-none">
          <div className="font-display text-[10px] sm:text-[11px] font-bold text-[#fef3c7] truncate drop-shadow">
            {actor.speaker}
          </div>
        </div>
      </div>
    </div>
  );
}

function BranchThumbPortrait({
  sprite,
  speaker,
  bgTone,
}: {
  sprite: CharacterSpriteId;
  speaker: string;
  bgTone?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [sprite]);

  const art = getCharacterArt(sprite);
  const showArt = Boolean(art && !failed);
  const accent = bgTone ?? '#c99224';

  return (
    <div
      className="w-[46px] sm:w-[54px] aspect-[3/4] shrink-0 rounded-lg overflow-hidden border border-[#b59461] shadow-sm"
      style={{
        background: `radial-gradient(circle at 50% 38%, ${accent}b8 0%, #1c130c 82%)`,
      }}
    >
      {showArt && art ? (
        <img
          src={art.url}
          alt={speaker}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover ${art.filterClass ?? ''}`}
          style={{ objectPosition: art.objectPosition }}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center p-1">
          <VectorPortrait
            sprite={sprite}
            size={64}
            bg="transparent"
            responsive
            className="border-0 rounded-none w-full h-auto"
          />
        </div>
      )}
    </div>
  );
}

export function StoryInterludeModal({
  title,
  location,
  lines,
  hasBossNext,
  muted = false,
  onToggleMute,
  onComplete,
}: StoryInterludeModalProps) {
  const [queue, setQueue] = useState<DialogueLine[]>(lines);
  const [index, setIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);
  const [resolvedBranchSteps, setResolvedBranchSteps] = useState<Record<number, string>>({});
  const [selectedBoon, setSelectedBoon] = useState<InterludeBoon | undefined>(undefined);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const current = queue[index];
  const isLast = index >= queue.length - 1;

  const prefersReduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  useEffect(() => {
    setQueue(lines);
    setIndex(0);
    setResolvedBranchSteps({});
    setSelectedBoon(undefined);
  }, [lines]);

  useEffect(() => {
    if (!current) return;
    if (prefersReduced) {
      setVisibleChars(current.text.length);
      return;
    }
    setVisibleChars(0);
    const total = current.text.length;
    const stepChars = Math.max(2, Math.ceil(total / 48));
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev + stepChars >= total) {
          window.clearInterval(timer);
          return total;
        }
        return prev + stepChars;
      });
    }, 15);
    return () => window.clearInterval(timer);
  }, [index, current, prefersReduced]);

  const finishInterlude = useCallback(() => {
    stopVoice();
    onComplete(selectedBoon);
  }, [onComplete, selectedBoon]);

  const triggerVoice = useCallback(() => {
    if (!current || muted) return;
    setVoiceError(null);
    playVoice(current, {
      onStatus: (status, errorMessage) => {
        setVoiceStatus(status);
        setVoiceError(status === 'error' ? (errorMessage ?? 'Voice unavailable.') : null);
      },
    });
  }, [current, muted]);

  useEffect(() => {
    if (!current) return;
    if (muted) {
      stopVoice();
      setVoiceStatus('idle');
      setVoiceError(null);
      return;
    }
    triggerVoice();
    return () => {
      stopVoice();
    };
  }, [index, current, muted, triggerVoice]);

  useEffect(() => {
    if (muted || !current) return;
    const upcoming = [
      ...queue.slice(index + 1, index + 3),
      ...(current.branches?.flatMap((b) => b.lines.slice(0, 1)) ?? []),
    ];
    if (upcoming.length > 0) {
      preloadVoiceLines(upcoming);
    }
  }, [index, current, muted, queue]);

  const hasUnresolvedBranches = Boolean(
    current?.branches && current.branches.length > 0 && !resolvedBranchSteps[index]
  );
  const isTyping = current ? visibleChars < current.text.length : false;
  const showBranches = hasUnresolvedBranches && !isTyping;

  const handleChooseBranch = useCallback(
    (branch: DialogueBranchOption) => {
      if (!current || resolvedBranchSteps[index]) return;
      stopVoice();
      setResolvedBranchSteps((prev) => ({ ...prev, [index]: branch.id }));
      if (branch.boon) {
        setSelectedBoon(branch.boon);
      }
      setQueue((prev) => {
        const before = prev.slice(0, index + 1);
        const after = prev.slice(index + 1);
        return [...before, ...branch.lines, ...after];
      });
      setIndex(index + 1);
    },
    [current, index, resolvedBranchSteps]
  );

  const handleAdvance = useCallback(() => {
    if (!current) {
      finishInterlude();
      return;
    }
    if (visibleChars < current.text.length) {
      setVisibleChars(current.text.length);
      return;
    }
    if (hasUnresolvedBranches) {
      return;
    }
    if (isLast) {
      finishInterlude();
    } else {
      setIndex((i) => Math.min(queue.length - 1, i + 1));
    }
  }, [current, visibleChars, hasUnresolvedBranches, isLast, queue.length, finishInterlude]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showBranches && current?.branches) {
        if (e.key === '1' && current.branches[0]) {
          e.preventDefault();
          e.stopPropagation();
          handleChooseBranch(current.branches[0]);
          return;
        }
        if (e.key === '2' && current.branches[1]) {
          e.preventDefault();
          e.stopPropagation();
          handleChooseBranch(current.branches[1]);
          return;
        }
      }

      if (e.code === 'Space' || e.code === 'Enter') {
        if (showBranches && document.activeElement instanceof HTMLButtonElement) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        handleAdvance();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finishInterlude();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [showBranches, current, handleChooseBranch, handleAdvance, finishInterlude]);

  // Compute left & right speaker portraits so opposing voices appear side-by-side
  const { leftActor, rightActor, activeSide } = useMemo<{
    leftActor: StageSpeaker | null;
    rightActor: StageSpeaker | null;
    activeSide: 'left' | 'right';
  }>(() => {
    if (!current) return { leftActor: null, rightActor: null, activeSide: 'left' };

    const sideMap: Record<string, 'left' | 'right'> = {};
    let next: 'left' | 'right' = 'left';
    for (const line of queue) {
      if (!sideMap[line.speaker]) {
        sideMap[line.speaker] = next;
        next = next === 'left' ? 'right' : 'left';
      }
    }

    const activeSideVal = sideMap[current.speaker] ?? 'left';
    const active: StageSpeaker = {
      speaker: current.speaker,
      title: current.title,
      sprite: current.sprite,
      bgTone: current.bgTone,
      side: activeSideVal,
    };

    // Find companion speaker from prior lines, upcoming lines, or first distinct branch speaker
    let companion: StageSpeaker | null = null;
    for (let i = index - 1; i >= 0; i--) {
      if (queue[i].speaker !== current.speaker) {
        const c = queue[i];
        companion = {
          speaker: c.speaker,
          title: c.title,
          sprite: c.sprite,
          bgTone: c.bgTone,
          side: activeSideVal === 'left' ? 'right' : 'left',
        };
        break;
      }
    }
    if (!companion) {
      for (let i = index + 1; i < queue.length; i++) {
        if (queue[i].speaker !== current.speaker) {
          const c = queue[i];
          companion = {
            speaker: c.speaker,
            title: c.title,
            sprite: c.sprite,
            bgTone: c.bgTone,
            side: activeSideVal === 'left' ? 'right' : 'left',
          };
          break;
        }
      }
    }
    if (!companion && current.branches) {
      const otherBranch =
        current.branches.find((b) => b.speaker !== current.speaker) ?? current.branches[0];
      if (otherBranch && otherBranch.speaker !== current.speaker) {
        companion = {
          speaker: otherBranch.speaker,
          title: otherBranch.title,
          sprite: otherBranch.sprite,
          bgTone: otherBranch.bgTone,
          side: activeSideVal === 'left' ? 'right' : 'left',
        };
      }
    }

    if (activeSideVal === 'left') {
      return { leftActor: active, rightActor: companion, activeSide: 'left' };
    }
    return { leftActor: companion, rightActor: active, activeSide: 'right' };
  }, [current, index, queue]);

  if (!current) return null;

  const shownText = current.text.slice(0, visibleChars);
  const isSpeaking = !muted && voiceStatus === 'playing';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — Mid-Battle Chronicle`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140d07]/84 backdrop-blur-[3px] p-3 sm:p-5 select-none overflow-y-auto"
    >
      <div className="w-full max-w-[780px] rounded-2xl marble-panel border-2 border-[#c99224] shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden my-auto">
        {/* Top Chronicle Header */}
        <div className="bg-[#241a12] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 border-b border-[#c99224]/60">
          <div className="flex items-center gap-2 min-w-0">
            <ScrollText className="w-4 h-4 text-[#e5b23c] shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#e5b23c] truncate">
                {location} · Mid-Battle Chronicle
              </div>
              <h2 className="font-display text-sm sm:text-base font-bold text-[#fbf6ec] truncate">
                {title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-bold text-[#e7dac2]/80 tabular-nums">
              {index + 1}/{queue.length}
            </span>
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute voices' : 'Mute voices'}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#b59461]/50 bg-[#18110b] text-[11px] font-bold text-[#fde68a] hover:bg-[#2a1e13] cursor-pointer whitespace-nowrap shrink-0"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{muted ? 'Muted' : 'Voice'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Dual-Speaker Stage Banner */}
        <div className="bg-gradient-to-b from-[#1f160f] via-[#2a1d13] to-[#211710] px-4 sm:px-6 py-3 sm:py-4 border-b border-[#c99224]/45">
          <div className="flex items-end justify-center sm:justify-between gap-4 sm:gap-8 max-w-[460px] mx-auto">
            {leftActor ? (
              <InterludeStagePortrait
                actor={leftActor}
                isActive={activeSide === 'left'}
                isSpeaking={activeSide === 'left' && isSpeaking}
              />
            ) : (
              <div className="hidden sm:block w-[136px]" aria-hidden="true" />
            )}

            {rightActor && (
              <InterludeStagePortrait
                actor={rightActor}
                isActive={activeSide === 'right'}
                isSpeaking={activeSide === 'right' && isSpeaking}
              />
            )}
          </div>
        </div>

        {/* Speech Text, Citation & Branching Speaker Choices */}
        <div className="p-4 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#b59461]/40">
            <div>
              <span className="font-display text-lg sm:text-xl font-bold text-[#241a12]">
                {current.speaker}
              </span>
              {current.title && (
                <span className="ml-2 text-xs font-semibold text-[#9c3f26]">
                  {current.title}
                </span>
              )}
            </div>

            {!muted && (
              <button
                type="button"
                onClick={triggerVoice}
                aria-label="Replay voice line"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7a2d19] hover:text-[#241a12] cursor-pointer whitespace-nowrap shrink-0"
              >
                {voiceStatus === 'loading' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : voiceStatus === 'blocked' ? (
                  <Play className="w-3.5 h-3.5 fill-current" />
                ) : voiceStatus === 'error' ? (
                  <RotateCcw className="w-3.5 h-3.5 text-[#b91c1c]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>{voiceStatus === 'playing' ? 'Speaking' : 'Listen'}</span>
              </button>
            )}
          </div>

          <p
            onClick={handleAdvance}
            className="mt-3 text-sm sm:text-base font-medium leading-relaxed text-[#241a12] min-h-[4.2rem] cursor-pointer"
          >
            “{shownText}”
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            {current.source ? (
              <p className="text-[11px] font-semibold text-[#6b4310] italic">
                Source: {current.source}
              </p>
            ) : (
              <span />
            )}
            {selectedBoon && (
              <span className="text-[11px] font-bold text-[#15803d]">
                Wave Blessing: {selectedBoon.summary}
              </span>
            )}
          </div>

          {!muted && voiceStatus === 'error' && voiceError && (
            <p className="mt-1 text-[11px] font-medium text-[#b91c1c]" role="status">
              {voiceError}
            </p>
          )}

          {/* Branching Speaker Portrait Choices */}
          {showBranches && current.branches && (
            <div className="mt-4 pt-3 border-t border-[#b59461]/45">
              <p className="text-xs font-bold text-[#7a2d19] mb-2">
                {current.branchPrompt ?? 'Choose a voice to hear:'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {current.branches.map((branch, bIdx) => (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => handleChooseBranch(branch)}
                    className="group rounded-xl border-2 border-[#b59461] bg-[#fbf5e8] hover:border-[#9c3f26] hover:bg-[#fff9ed] focus-visible:outline-2 focus-visible:outline-[#9c3f26] p-2.5 text-left flex items-center gap-3 transition-colors cursor-pointer"
                  >
                    <BranchThumbPortrait
                      sprite={branch.sprite}
                      speaker={branch.speaker}
                      bgTone={branch.bgTone}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-semibold text-[#6b4310] truncate">
                        <span className="font-display font-bold text-[#241a12]">
                          {bIdx + 1}. {branch.speaker}
                        </span>
                        {branch.title ? ` · ${branch.title}` : ''}
                      </div>
                      <div className="text-xs font-bold text-[#7a2d19] group-hover:text-[#5c1e0f] leading-snug mt-0.5">
                        {branch.label}
                      </div>
                      <div className="text-[11px] font-medium text-[#4a3728] mt-0.5 truncate">
                        {branch.promptHint}
                        {branch.boon ? ` · ${branch.boon.summary}` : ''}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="mt-4 pt-3 border-t border-[#b59461]/40 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={finishInterlude}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#b59461] bg-[#f6ecd7] text-xs font-bold text-[#4a3728] hover:bg-[#ede0c5] cursor-pointer whitespace-nowrap shrink-0"
            >
              <SkipForward className="w-3.5 h-3.5" /> Skip
            </button>

            <div className="flex items-center gap-2">
              {showBranches ? (
                <span className="text-[11px] font-semibold text-[#6b4310]">
                  Select 1 or 2 to hear a speaker
                </span>
              ) : (
                <>
                  <span className="hidden sm:inline text-[11px] font-medium text-[#6b4310]">
                    Space / Enter
                  </span>
                  <button
                    type="button"
                    onClick={handleAdvance}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bronze-btn text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isLast && !isTyping ? (
                      <>
                        <Swords className="w-4 h-4" />
                        <span>{hasBossNext ? 'Face the Foe' : 'Continue Battle'}</span>
                      </>
                    ) : (
                      <>
                        <span>{isTyping ? 'Reveal' : 'Next'}</span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
