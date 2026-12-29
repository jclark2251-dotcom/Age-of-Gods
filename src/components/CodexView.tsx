import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Lock,
  Map,
  Package,
  ShieldAlert,
  Skull,
  Sparkles,
  Square,
  Swords,
  Volume2,
  X,
} from 'lucide-react';
import { getBestiaryArt, getCharacterArt } from '../game/assets';
import { sound } from '../game/audio';
import { BESTIARY_ENTRIES, type BestiaryEntry } from '../game/data/bestiary';
import { CHAPTERS } from '../game/data/chapters';
import { CODEX_ENTRIES } from '../game/data/codex';
import { RELIC_CODEX_ENTRIES, type RelicCodexEntry } from '../game/data/relics';
import type { CharacterSpriteId, ProgressState } from '../game/types';
import { playVoice, stopVoice, type VoiceStatus } from '../game/voicePlayer';
import { VectorPortrait } from './VectorPortrait';

interface CodexViewProps {
  completedIds?: string[];
  progress?: ProgressState;
  onJumpToChapter?: (chapterId: string) => void;
}

export function CodexView({
  completedIds = [],
  progress,
  onJumpToChapter,
}: CodexViewProps) {
  const [filter, setFilter] = useState<'bestiary' | 'lore' | 'relics' | 'story'>('bestiary');
  const [loreCategory, setLoreCategory] = useState<'all' | 'gods' | 'heroes' | 'monsters'>('all');
  const [bestiaryFilter, setBestiaryFilter] = useState<'all' | 'defeated' | 'locked'>('all');
  const [kindFilter, setKindFilter] = useState<'all' | 'boss' | 'monster'>('all');
  const [relicFilter, setRelicFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [isComparingRelics, setIsComparingRelics] = useState(false);
  const [revealAll, setRevealAll] = useState(false);
  const [openFoeId, setOpenFoeId] = useState<string | null>(null);
  const [openRelicId, setOpenRelicId] = useState<string | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [narratingId, setNarratingId] = useState<string | null>(null);
  const [narrateStatus, setNarrateStatus] = useState<VoiceStatus>('idle');
  const [narrateError, setNarrateError] = useState<string | null>(null);

  const handleToggleNarrate = (
    id: string,
    text: string,
    speaker: string,
    sprite: CharacterSpriteId
  ) => {
    if (narratingId === id && (narrateStatus === 'playing' || narrateStatus === 'loading')) {
      stopVoice();
      setNarratingId(null);
      setNarrateStatus('idle');
      setNarrateError(null);
      return;
    }

    const safeText = text.trim().slice(0, 1180);
    setVoiceStatus('idle');
    setNarratingId(id);
    setNarrateStatus('loading');
    setNarrateError(null);

    void playVoice(
      { speaker, sprite, text: safeText },
      {
        onStatus: (status, errMessage) => {
          setNarrateStatus(status);
          if (status === 'error') {
            setNarrateError(errMessage ?? 'Could not load voice narration.');
          } else if (status === 'blocked') {
            setNarrateError('Tap again to allow audio playback.');
          } else if (status === 'idle') {
            setNarratingId((prev) => (prev === id ? null : prev));
            setNarrateError(null);
          } else {
            setNarrateError(null);
          }
        },
        onEnded: () => {
          setNarratingId((prev) => (prev === id ? null : prev));
          setNarrateStatus('idle');
          setNarrateError(null);
        },
      }
    );
  };

  const resolvedCompleted = progress?.completedIds ?? completedIds;

  const items = useMemo(
    () =>
      loreCategory === 'all'
        ? CODEX_ENTRIES
        : CODEX_ENTRIES.filter((e) => e.category === loreCategory),
    [loreCategory]
  );

  const defeatedCount = useMemo(
    () =>
      BESTIARY_ENTRIES.filter((b) =>
        b.chapterIds.some((id) => resolvedCompleted.includes(id))
      ).length,
    [resolvedCompleted]
  );

  const defeatedBossCount = useMemo(
    () =>
      BESTIARY_ENTRIES.filter(
        (b) => b.kind === 'boss' && b.chapterIds.some((id) => resolvedCompleted.includes(id))
      ).length,
    [resolvedCompleted]
  );

  const defeatedMonsterCount = useMemo(
    () =>
      BESTIARY_ENTRIES.filter(
        (b) => b.kind === 'monster' && b.chapterIds.some((id) => resolvedCompleted.includes(id))
      ).length,
    [resolvedCompleted]
  );

  const unlockedRelicsCount = useMemo(
    () =>
      RELIC_CODEX_ENTRIES.filter((r) => resolvedCompleted.includes(r.chapterId)).length,
    [resolvedCompleted]
  );

  const bestiaryItems = useMemo(() => {
    return BESTIARY_ENTRIES.filter((b) => {
      const defeated = b.chapterIds.some((id) => resolvedCompleted.includes(id));
      if (bestiaryFilter === 'defeated' && !defeated) return false;
      if (bestiaryFilter === 'locked' && defeated) return false;
      if (kindFilter !== 'all' && b.kind !== kindFilter) return false;
      return true;
    });
  }, [bestiaryFilter, kindFilter, resolvedCompleted]);

  const relicItems = useMemo(() => {
    return RELIC_CODEX_ENTRIES.filter((r) => {
      const unlocked = resolvedCompleted.includes(r.chapterId);
      if (relicFilter === 'unlocked' && !unlocked) return false;
      if (relicFilter === 'locked' && unlocked) return false;
      return true;
    });
  }, [relicFilter, resolvedCompleted]);

  const activeIndex = useMemo(
    () => (openFoeId ? bestiaryItems.findIndex((b) => b.id === openFoeId) : -1),
    [bestiaryItems, openFoeId]
  );

  const activeEntry: BestiaryEntry | null = activeIndex >= 0 ? bestiaryItems[activeIndex] : null;

  const activeRelic = useMemo(
    () => (openRelicId ? RELIC_CODEX_ENTRIES.find((r) => r.id === openRelicId) ?? null : null),
    [openRelicId]
  );

  useEffect(() => {
    stopVoice();
    setVoiceStatus('idle');
    setNarratingId(null);
    setNarrateStatus('idle');
    setNarrateError(null);
    return () => {
      stopVoice();
    };
  }, [openFoeId, openRelicId, filter]);

  useEffect(() => {
    if (!activeEntry && !activeRelic) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenFoeId(null);
        setOpenRelicId(null);
      } else if (activeEntry && e.key === 'ArrowRight' && bestiaryItems.length > 1) {
        const nextIdx = (activeIndex + 1) % bestiaryItems.length;
        setOpenFoeId(bestiaryItems[nextIdx].id);
      } else if (activeEntry && e.key === 'ArrowLeft' && bestiaryItems.length > 1) {
        const prevIdx = (activeIndex - 1 + bestiaryItems.length) % bestiaryItems.length;
        setOpenFoeId(bestiaryItems[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeEntry, activeIndex, bestiaryItems, activeRelic]);

  const progressPct = Math.round((defeatedCount / BESTIARY_ENTRIES.length) * 100);
  const relicProgressPct = Math.round((unlockedRelicsCount / RELIC_CODEX_ENTRIES.length) * 100);

  const handleToggleVoice = (entry: BestiaryEntry) => {
    if (!entry.voiceLine) return;
    if (voiceStatus === 'playing' || voiceStatus === 'loading') {
      stopVoice();
      setVoiceStatus('idle');
      return;
    }
    setNarratingId(null);
    setNarrateStatus('idle');
    setNarrateError(null);
    void playVoice(entry.voiceLine, {
      onStatus: (status) => setVoiceStatus(status),
      onEnded: () => setVoiceStatus('idle'),
    });
  };

  const hasRecommendedCounter = (entry: BestiaryEntry): boolean | null => {
    if (!progress) return null;
    const g = entry.weaknessGuide;
    if (g.blessingId) return progress.unlockedBlessings.includes(g.blessingId);
    if (g.relicId) return progress.unlockedRelics.includes(g.relicId);
    if (g.oathId) return progress.activeOath === g.oathId;
    return null;
  };

  return (
    <div className="max-w-[1200px] mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-20 md:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4 pb-3 sm:pb-5 border-b-2 border-[#b59461]/60">
        <div>
          <p className="text-[11px] sm:text-xs font-bold text-[#9c3f26] tabular-nums">
            {filter === 'story'
              ? `${CHAPTERS.length} myths · Hesiod, Apollodorus & Homer`
              : filter === 'bestiary'
                ? `${defeatedBossCount}/12 bosses · ${defeatedMonsterCount}/4 monster ranks defeated`
                : filter === 'relics'
                  ? `${unlockedRelicsCount}/${RELIC_CODEX_ENTRIES.length} mythological artifacts discovered`
                  : `${CODEX_ENTRIES.length} mythological entries`}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#241a12] leading-tight">
            {filter === 'story'
              ? 'The Complete Story'
              : filter === 'bestiary'
                ? 'Bestiary & Weakness Guides'
                : filter === 'relics'
                  ? 'Mythological Relics Gallery'
                  : 'Mythology Codex'}
          </h1>
        </div>

        <div
          className="flex items-center gap-1 p-1 rounded-xl bg-[#e7dac2] border border-[#b59461] w-full sm:w-fit overflow-x-auto"
          role="tablist"
          aria-label="Codex sections"
        >
          {[
            { id: 'bestiary' as const, label: 'Bestiary' },
            { id: 'lore' as const, label: 'Lore' },
            { id: 'relics' as const, label: 'Relics' },
            { id: 'story' as const, label: 'Story' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={filter === t.id}
              onClick={() => setFilter(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === t.id
                  ? 'bg-[#9c3f26] text-[#fbf6ec] shadow-sm'
                  : 'text-[#4a3728] hover:text-[#241a12]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filter === 'story' ? (
        <div className="mt-4 space-y-3">
          {CHAPTERS.map((ch) => (
            <article key={ch.id} className="rounded-xl marble-panel p-4 sm:p-5">
              <div className="flex items-center gap-3 pb-3 border-b border-[#b59461]/45">
                {(() => {
                  const heroArt = getCharacterArt(ch.hero);
                  return heroArt ? (
                    <div className="w-13 h-13 rounded-lg overflow-hidden border-2 border-[#6b4310] bg-[#164268] shrink-0">
                      <img
                        src={heroArt.url}
                        alt={ch.heroName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  ) : (
                    <VectorPortrait
                      sprite={ch.hero}
                      size={52}
                      bg="#164268"
                      className="border-2 border-[#6b4310]"
                    />
                  );
                })()}
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#9c3f26] tabular-nums">
                    {ch.order}. {ch.actLabel} · {ch.location}
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#241a12] leading-tight">
                    {ch.title}
                  </h2>
                </div>
              </div>

              <div className="mt-3 space-y-2.5">
                {[...ch.introDialogue, ...ch.outroDialogue].map((line, idx) => (
                  <div key={idx} className="text-xs sm:text-sm leading-relaxed text-[#3c2d20]">
                    <span className="font-bold text-[#241a12]">{line.speaker}:</span>{' '}
                    {line.text}
                    {line.source && (
                      <span className="ml-1.5 text-[10px] font-semibold text-[#725a45]">
                        ({line.source})
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : filter === 'relics' ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl marble-panel p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs font-bold text-[#241a12] mb-1.5 tabular-nums">
                <span>Relic Discovery Record</span>
                <span className="text-[#9c3f26]">
                  {relicProgressPct}% ({unlockedRelicsCount}/{RELIC_CODEX_ENTRIES.length} Artifacts)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#241a12]/12 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#9c3f26] to-[#e5b23c] transition-all duration-300"
                  style={{ width: `${relicProgressPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#e7dac2] border border-[#b59461]">
                {[
                  { id: 'all' as const, label: 'All Relics' },
                  { id: 'unlocked' as const, label: `Discovered (${unlockedRelicsCount})` },
                  { id: 'locked' as const, label: 'Locked' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRelicFilter(tab.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      relicFilter === tab.id
                        ? 'bg-[#241a12] text-[#faf4e7]'
                        : 'text-[#4a3728] hover:text-[#241a12]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setRevealAll((r) => !r)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#faf4e7] border border-[#b59461] text-[11px] font-bold text-[#164268] hover:bg-[#efe2ca] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {revealAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {revealAll ? 'Hide Locked' : 'Reveal All Relics'}
              </button>

              <button
                type="button"
                onClick={() => setIsComparingRelics((c) => !c)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isComparingRelics
                    ? 'bg-[#9c3f26] text-[#fbf6ec] border-[#9c3f26]'
                    : 'bg-[#faf4e7] text-[#164268] border-[#b59461] hover:bg-[#efe2ca]'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                {isComparingRelics ? 'Grid View' : 'Side-by-Side Compare'}
              </button>
            </div>
          </div>

          {isComparingRelics ? (
            <div className="rounded-2xl marble-panel p-4 sm:p-6 overflow-x-auto">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#b59461]/45">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#241a12]">
                    Side-by-Side Artifact Comparison
                  </h3>
                  <p className="text-xs text-[#4a3728]">
                    Comparing all discovered and revealed mythological relics across combat stats and lore effects.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsComparingRelics(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#241a12] text-[#faf4e7] text-xs font-bold cursor-pointer"
                >
                  Back to Grid
                </button>
              </div>

              <div className="min-w-[700px] grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-4">
                {relicItems
                  .filter((relic) => resolvedCompleted.includes(relic.chapterId) || revealAll)
                  .map((relic) => (
                    <div
                      key={relic.id}
                      className="rounded-xl p-4 bg-[#faf4e7] border-2 border-[#b59461]/60 flex flex-col justify-between space-y-3 shadow-md"
                    >
                      <div className="text-center pb-3 border-b border-[#b59461]/30">
                        <div
                          className="w-14 h-14 rounded-xl mx-auto flex items-center justify-center shadow-md border border-[#e5b23c] mb-2"
                          style={{
                            background: `linear-gradient(135deg, ${relic.accent}ff 0%, #241a12 100%)`,
                          }}
                        >
                          <Package className="w-7 h-7 text-[#faf4e7]" />
                        </div>
                        <div className="text-[10px] font-bold text-[#9c3f26]">
                          {relic.actLabel}
                        </div>
                        <h4 className="font-display text-base font-bold text-[#241a12] mt-0.5">
                          {relic.name}
                        </h4>
                        <p className="text-[11px] font-medium text-[#725a45]">{relic.epithet}</p>
                      </div>

                      <div className="space-y-2.5 text-xs">
                        <div>
                          <div className="font-bold text-[#164268]">Gameplay Bonus</div>
                          <div className="font-display font-bold text-[#241a12] mt-0.5">
                            {relic.effect}
                          </div>
                        </div>

                        <div>
                          <div className="font-bold text-[#725a45]">Mythological Source</div>
                          <div className="text-[#3c2d20] mt-0.5">{relic.source}</div>
                        </div>

                        <div>
                          <div className="font-bold text-[#725a45]">Origin History</div>
                          <div className="text-[#3c2d20] leading-relaxed mt-0.5 line-clamp-3">
                            {relic.origin}
                          </div>
                        </div>

                        <div>
                          <div className="font-bold text-[#725a45]">Tactical Note</div>
                          <div className="text-[#3c2d20] leading-relaxed mt-0.5 line-clamp-3">
                            {relic.tacticalNote}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playUiClick();
                          setOpenRelicId(relic.id);
                        }}
                        className="w-full mt-2 py-1.5 rounded-lg bronze-btn text-xs font-bold cursor-pointer"
                      >
                        Inspect Dossier →
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          ) : relicItems.length === 0 ? (
            <div className="rounded-xl marble-panel p-6 sm:p-8 text-center">
              <Package className="w-8 h-8 text-[#9c3f26]/65 mx-auto mb-2" />
              <h2 className="font-display text-lg font-bold text-[#241a12]">
                No matching relics found
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#4a3728]">
                Advance through story chapters on the Greece Map to discover legendary artifacts and unearth their history.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relicItems.map((relic) => {
                const unlocked = resolvedCompleted.includes(relic.chapterId) || revealAll;

                return (
                  <button
                    key={relic.id}
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setOpenRelicId(relic.id);
                    }}
                    className="group text-left rounded-2xl marble-panel overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-1 cursor-pointer"
                  >
                    <div>
                      <div
                        className="relative h-44 w-full overflow-hidden flex items-center justify-center p-6 shadow-inner"
                        style={{
                          background: `radial-gradient(circle at 50% 40%, ${relic.accent}33 0%, #1c130d 75%)`,
                        }}
                      >
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 border-4 border-[#b59461]/40 rounded-xl m-2 pointer-events-none"
                        />

                        <div className="relative z-10 flex flex-col items-center text-center">
                          <div
                            className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg border-2 border-[#e5b23c] mb-2 transform group-hover:scale-110 transition-transform duration-300"
                            style={{
                              background: `linear-gradient(135deg, ${relic.accent}ff 0%, #241a12 100%)`,
                            }}
                          >
                            {unlocked ? (
                              <Package className="w-8 h-8 text-[#faf4e7]" />
                            ) : (
                              <Lock className="w-7 h-7 text-[#faf4e7]/70" />
                            )}
                          </div>

                          <div className="text-[10px] font-bold text-[#fde68a] uppercase tracking-wider">
                            {unlocked ? relic.actLabel : 'Locked Artifact'}
                          </div>
                        </div>

                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#120c07]/95 via-transparent to-transparent"
                        />

                        <div className="absolute bottom-2.5 left-3.5 right-3.5 z-20 flex items-center justify-between text-[11px] font-bold text-[#fbf6ec]">
                          <span className="truncate">{relic.name}</span>
                          <span className="text-[#fde68a] shrink-0">{unlocked ? 'Inspect →' : 'Locked'}</span>
                        </div>
                      </div>

                      <div className="p-4 pb-2 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#725a45] tabular-nums">
                          <span>{relic.epithet}</span>
                          <span className="text-[#9c3f26]">{relic.source}</span>
                        </div>
                        <p className="text-xs text-[#3c2d20] leading-relaxed line-clamp-2">
                          {unlocked
                            ? relic.lore
                            : `Conquer ${relic.actLabel} on the Greece Map to discover this divine artifact.`}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 py-3 mt-1 border-t border-[#b59461]/45 flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#164268] truncate">
                        {unlocked ? relic.effect : 'Secret Lore & Power'}
                      </span>
                      <span className="font-bold text-[#9c3f26] whitespace-nowrap shrink-0 group-hover:translate-x-0.5 transition-transform">
                        {unlocked ? 'View Relic →' : 'Unlock →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeRelic && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#140d07]/75 backdrop-blur-sm p-3 sm:p-6"
              onClick={() => setOpenRelicId(null)}
              role="dialog"
              aria-modal="true"
              aria-label={`${activeRelic.name} Relic History and Lore`}
            >
              {(() => {
                const relic = activeRelic;
                const isUnlocked = resolvedCompleted.includes(relic.chapterId) || revealAll;
                const firstChapter = CHAPTERS.find((c) => c.id === relic.chapterId);

                return (
                  <div
                    className="relative w-full max-w-2xl max-h-[90vh] rounded-2xl marble-panel overflow-hidden flex flex-col shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div
                      className="relative h-48 sm:h-56 w-full shrink-0 overflow-hidden flex items-center justify-center p-6"
                      style={{
                        background: `radial-gradient(circle at 50% 40%, ${relic.accent}55 0%, #1c130d 80%)`,
                      }}
                    >
                      {isUnlocked && (
                        <div className="absolute top-3 left-3 z-20 flex flex-col items-start gap-1 max-w-[65%]">
                          <button
                            type="button"
                            disabled={
                              Boolean(progress?.muted) &&
                              !(narratingId === relic.id && narrateStatus === 'playing')
                            }
                            onClick={() =>
                              handleToggleNarrate(
                                relic.id,
                                `${relic.name}, ${relic.epithet}. ${relic.lore} Its origin: ${relic.origin}. In battle: ${relic.effect}.`,
                                'Gaia',
                                'gaia'
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#120c07]/85 hover:bg-[#9c3f26] disabled:opacity-50 text-[#fbf6ec] border border-[#e5b23c]/60 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            {narratingId === relic.id && narrateStatus === 'playing' ? (
                              <>
                                <Square className="w-3 h-3 text-[#fde68a] fill-current" />
                                <span>Stop</span>
                              </>
                            ) : (
                              <>
                                <Volume2
                                  className={`w-3.5 h-3.5 ${
                                    narratingId === relic.id && narrateStatus === 'loading'
                                      ? 'text-[#fde68a] animate-pulse'
                                      : ''
                                  }`}
                                />
                                <span>
                                  {narratingId === relic.id && narrateStatus === 'loading'
                                    ? 'Loading…'
                                    : 'Narrate'}
                                </span>
                              </>
                            )}
                          </button>
                          {narratingId === relic.id && narrateError && (
                            <span className="px-2 py-0.5 rounded bg-[#120c07]/90 border border-[#e5b23c]/40 text-[10px] font-semibold text-[#fde68a]">
                              {narrateError}
                            </span>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setOpenRelicId(null)}
                        aria-label="Close relic modal"
                        className="absolute top-3 right-3 z-20 p-2 rounded-lg bg-[#120c07]/85 hover:bg-[#9c3f26] text-[#fbf6ec] border border-[#e5b23c]/60 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      <div className="relative z-10 flex flex-col items-center text-center">
                        <div
                          className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-xl border-2 border-[#e5b23c] mb-3"
                          style={{
                            background: `linear-gradient(135deg, ${relic.accent}ff 0%, #241a12 100%)`,
                          }}
                        >
                          <Package className="w-10 h-10 text-[#faf4e7]" />
                        </div>
                        <div className="text-xs font-bold text-[#fde68a]">
                          {relic.actLabel} · {relic.source}
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fbf6ec] mt-0.5">
                          {relic.name}
                        </h2>
                        <p className="text-xs font-medium text-[#e7dac2]">{relic.epithet}</p>
                      </div>
                    </div>

                    <div className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-4">
                      {isUnlocked ? (
                        <>
                          <div className="rounded-xl p-3.5 bg-[#faf4e7] border border-[#b59461]/60">
                            <div className="text-[11px] font-bold text-[#9c3f26]">Gameplay Power</div>
                            <div className="font-display text-sm sm:text-base font-bold text-[#241a12] mt-0.5">
                              {relic.effect}
                            </div>
                          </div>

                          <div className="space-y-2 text-xs sm:text-sm text-[#3c2d20] leading-relaxed">
                            <p>
                              <strong className="text-[#241a12]">Mythological Origin:</strong> {relic.origin}
                            </p>
                            <p>{relic.lore}</p>
                            <p>{relic.extendedLore}</p>
                          </div>

                          <div className="rounded-xl p-3 bg-[#faf4e7]/85 border border-[#b59461]/50 text-xs">
                            <div className="font-bold text-[#164268] mb-1">Tactical Chronicle Note</div>
                            <p className="text-[#3c2d20] leading-relaxed">{relic.tacticalNote}</p>
                          </div>
                        </>
                      ) : (
                        <div className="p-5 text-center space-y-3">
                          <Lock className="w-8 h-8 text-[#9c3f26] mx-auto" />
                          <h3 className="font-display text-lg font-bold text-[#241a12]">
                            Relic Locked in Story
                          </h3>
                          <p className="text-xs sm:text-sm text-[#4a3728]">
                            Conquer <strong>{relic.actLabel}</strong> on the Greece Map to discover <strong>{relic.name}</strong> and unlock its permanent lore history.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="px-4 sm:px-6 py-3 bg-[#e7dac2]/95 border-t border-[#b59461] flex items-center justify-between gap-2 shrink-0">
                      {onJumpToChapter && firstChapter ? (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenRelicId(null);
                            onJumpToChapter(firstChapter.id);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bronze-btn text-xs font-bold cursor-pointer"
                        >
                          <Map className="w-3.5 h-3.5" />
                          View on Map
                        </button>
                      ) : <div />}
                      <button
                        type="button"
                        onClick={() => setOpenRelicId(null)}
                        className="px-3 py-1.5 rounded-lg bg-[#241a12] text-[#faf4e7] text-xs font-bold cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      ) : filter === 'bestiary' ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl marble-panel p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs font-bold text-[#241a12] mb-1.5 tabular-nums">
                <span>Bestiary Completion Record</span>
                <span className="text-[#9c3f26]">
                  {progressPct}% ({defeatedCount}/{BESTIARY_ENTRIES.length} Foes)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#241a12]/12 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#9c3f26] to-[#e5b23c] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#e7dac2] border border-[#b59461]">
                {[
                  { id: 'all' as const, label: 'All Foes' },
                  { id: 'defeated' as const, label: `Defeated (${defeatedCount})` },
                  { id: 'locked' as const, label: 'Undefeated' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBestiaryFilter(tab.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      bestiaryFilter === tab.id
                        ? 'bg-[#241a12] text-[#faf4e7]'
                        : 'text-[#4a3728] hover:text-[#241a12]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#e7dac2] border border-[#b59461]">
                {[
                  { id: 'all' as const, label: 'All Classes' },
                  { id: 'boss' as const, label: 'Bosses' },
                  { id: 'monster' as const, label: 'Monsters' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setKindFilter(tab.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      kindFilter === tab.id
                        ? 'bg-[#164268] text-[#faf4e7]'
                        : 'text-[#4a3728] hover:text-[#241a12]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setRevealAll((r) => !r)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#faf4e7] border border-[#b59461] text-[11px] font-bold text-[#164268] hover:bg-[#efe2ca] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {revealAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {revealAll ? 'Hide Locked' : 'Reveal All Lore'}
              </button>
            </div>
          </div>

          {bestiaryItems.length === 0 ? (
            <div className="rounded-xl marble-panel p-6 sm:p-8 text-center">
              <Skull className="w-8 h-8 text-[#9c3f26]/65 mx-auto mb-2" />
              <h2 className="font-display text-lg font-bold text-[#241a12]">
                {bestiaryFilter === 'defeated'
                  ? 'No matching defeated monsters or bosses yet'
                  : 'All matching foes already recorded'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#4a3728]">
                {bestiaryFilter === 'defeated'
                  ? 'Conquer battles on the Greece Map to record defeated foes and unlock their weakness guides — or toggle All Foes / Reveal All Lore above.'
                  : 'Every foe in this filter has already been defeated in battle.'}
              </p>
              {bestiaryFilter === 'defeated' && (
                <button
                  type="button"
                  onClick={() => setBestiaryFilter('all')}
                  className="mt-4 px-4 py-2 rounded-lg bronze-btn text-xs font-bold cursor-pointer"
                >
                  Browse All Foes
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {bestiaryItems.map((entry) => {
                const defeated = entry.chapterIds.some((id) => resolvedCompleted.includes(id));
                const unlocked = defeated || revealAll;
                const bestiaryArt = getBestiaryArt(entry.sprite);

                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setOpenFoeId(entry.id);
                    }}
                    className="group text-left rounded-2xl marble-panel overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-1 cursor-pointer"
                  >
                    <div>
                      <div
                        className="relative h-48 w-full overflow-hidden flex items-end"
                        style={{
                          background: `radial-gradient(circle at 60% 35%, ${entry.accent}cc 0%, #2b1a10 72%, #140d07 100%)`,
                        }}
                      >
                        {bestiaryArt ? (
                          <img
                            src={bestiaryArt.url}
                            alt={entry.name}
                            referrerPolicy="no-referrer"
                            className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                              unlocked
                                ? bestiaryArt.filterClass ?? ''
                                : 'grayscale-[65%] brightness-75 contrast-105'
                            }`}
                            style={{ objectPosition: bestiaryArt.objectPosition }}
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <VectorPortrait
                              sprite={entry.sprite}
                              size={136}
                              bg="transparent"
                              className={`border-0 rounded-none ${
                                unlocked ? '' : 'grayscale-[65%] brightness-75'
                              }`}
                            />
                          </div>
                        )}

                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#120c07]/95 via-[#120c07]/25 to-transparent"
                        />

                        <div className="relative z-10 w-full p-3.5 flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#fde68a]">
                              {defeated ? (
                                <Check className="w-3 h-3 text-[#86efac] shrink-0" />
                              ) : unlocked ? (
                                <Eye className="w-3 h-3 shrink-0" />
                              ) : (
                                <Lock className="w-3 h-3 shrink-0" />
                              )}
                              <span>
                                {defeated
                                  ? entry.immortal
                                    ? 'Bound'
                                    : 'Defeated'
                                  : unlocked
                                    ? 'Preview'
                                    : 'Locked'}
                              </span>
                              <span aria-hidden="true" className="opacity-60">·</span>
                              <span>{entry.kind === 'boss' ? 'Boss' : 'Monster'}</span>
                            </div>
                            <h2 className="font-display text-lg font-bold text-[#fbf6ec] leading-tight truncate mt-0.5">
                              {entry.name}
                            </h2>
                            <p className="text-[11px] font-medium text-[#e7dac2]/90 truncate">
                              {entry.epithet}
                            </p>
                          </div>

                          <div className="shrink-0 text-right">
                            <div className="text-[10px] font-bold text-[#fde68a] tabular-nums">
                              Threat {entry.danger}/5
                            </div>
                            <div className="mt-1 flex items-center justify-end gap-0.5" aria-hidden="true">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <span
                                  key={i}
                                  className={`w-2 h-1.5 rounded-xs ${
                                    i < entry.danger ? 'bg-[#e5b23c]' : 'bg-[#fbf6ec]/25'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 pb-2 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#725a45] tabular-nums">
                          <span>{entry.location}</span>
                          <span className="text-[#9c3f26]">{entry.stats.hp}</span>
                        </div>
                        <p className="text-xs text-[#3c2d20] leading-relaxed line-clamp-2">
                          {unlocked
                            ? entry.lore
                            : `Defeat ${entry.name} at ${entry.location} to record their lore and weakness guide.`}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 py-3 mt-1 border-t border-[#b59461]/45 flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#164268] truncate">
                        {unlocked ? `Counter: ${entry.counterAbility}` : entry.actLabel}
                      </span>
                      <span className="font-bold text-[#9c3f26] whitespace-nowrap shrink-0 group-hover:translate-x-0.5 transition-transform">
                        {unlocked ? 'Open Guide →' : 'Inspect →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeEntry && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#140d07]/75 backdrop-blur-sm p-3 sm:p-6"
              onClick={() => setOpenFoeId(null)}
              role="dialog"
              aria-modal="true"
              aria-label={`${activeEntry.name} Lore and Weakness Guide`}
            >
              {(() => {
                const entry = activeEntry;
                const isDefeated = entry.chapterIds.some((id) => resolvedCompleted.includes(id));
                const isUnlocked = isDefeated || revealAll;
                const bestiaryArt = getBestiaryArt(entry.sprite);
                const ownedCounter = hasRecommendedCounter(entry);
                const firstChapter = CHAPTERS.find((c) => c.id === entry.chapterIds[0]);

                return (
                  <div
                    className="relative w-full max-w-3xl max-h-[90vh] rounded-2xl marble-panel overflow-hidden flex flex-col shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div
                      className="relative h-52 sm:h-64 w-full shrink-0 overflow-hidden flex items-end"
                      style={{
                        background: `radial-gradient(circle at 72% 45%, ${entry.accent}cc 0%, #2b1a10 72%, #140d07 100%)`,
                      }}
                    >
                      {bestiaryArt ? (
                        <img
                          src={bestiaryArt.url}
                          alt={entry.name}
                          referrerPolicy="no-referrer"
                          className={`absolute inset-0 w-full h-full object-cover ${
                            isUnlocked
                              ? bestiaryArt.filterClass ?? ''
                              : 'grayscale-[65%] brightness-75 contrast-105'
                          }`}
                          style={{ objectPosition: bestiaryArt.objectPosition }}
                        />
                      ) : (
                        <div className="absolute right-6 bottom-0 w-36 sm:w-44 aspect-square pointer-events-none">
                          <VectorPortrait
                            sprite={entry.sprite}
                            size={170}
                            bg="transparent"
                            className={`border-0 rounded-none ${
                              isUnlocked ? '' : 'grayscale-[65%] brightness-75'
                            }`}
                          />
                        </div>
                      )}

                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#120c07]/95 via-[#120c07]/35 to-[#120c07]/20"
                      />

                      <button
                        type="button"
                        onClick={() => setOpenFoeId(null)}
                        aria-label="Close bestiary entry"
                        className="absolute top-3 right-3 z-20 p-2 rounded-lg bg-[#120c07]/85 hover:bg-[#9c3f26] text-[#fbf6ec] border border-[#e5b23c]/60 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      <div className="relative z-10 w-full p-4 sm:p-5 flex flex-wrap items-end justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-[#fde68a]">
                            {isDefeated
                              ? entry.immortal
                                ? 'Bound in Battle'
                                : 'Defeated'
                              : isUnlocked
                                ? 'Preview Record'
                                : 'Undefeated'}
                            <span className="mx-1.5 opacity-60" aria-hidden="true">·</span>
                            <span>{entry.kind === 'boss' ? 'Mythic Boss' : 'Monster Rank'}</span>
                            <span className="mx-1.5 opacity-60" aria-hidden="true">·</span>
                            <span className="text-[#f3ead8]/90">{entry.location}</span>
                          </div>
                          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fbf6ec] leading-tight">
                            {entry.name}
                          </h2>
                          <p className="text-xs sm:text-sm font-medium text-[#e7dac2]">
                            {entry.epithet}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {isUnlocked && entry.voiceLine && (
                            <button
                              type="button"
                              onClick={() => handleToggleVoice(entry)}
                              disabled={Boolean(progress?.muted) && voiceStatus !== 'playing'}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#120c07]/85 hover:bg-[#9c3f26] text-[#fbf6ec] border border-[#e5b23c]/70 text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {voiceStatus === 'playing' ? (
                                <>
                                  <Square className="w-3.5 h-3.5 fill-current" />
                                  <span>Stop</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5 text-[#fde68a]" />
                                  <span>Hear Cry</span>
                                </>
                              )}
                            </button>
                          )}

                          <div className="text-right">
                            <div className="text-[10px] font-bold text-[#fde68a] tabular-nums">
                              Threat {entry.danger}/5
                            </div>
                            <div className="mt-1 flex items-center justify-end gap-0.5" aria-hidden="true">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <span
                                  key={i}
                                  className={`w-2.5 h-2 rounded-xs ${
                                    i < entry.danger ? 'bg-[#e5b23c]' : 'bg-[#fbf6ec]/25'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="overflow-y-auto flex-1">
                      {isUnlocked ? (
                        <div className="p-4 sm:p-6 space-y-5">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-[#b59461]/45 tabular-nums">
                            <div>
                              <div className="text-[11px] font-bold text-[#725a45]">Health</div>
                              <div className="font-display text-sm sm:text-base font-bold text-[#241a12] mt-0.5">
                                {entry.stats.hp}
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] font-bold text-[#725a45]">Move Speed</div>
                              <div className="font-display text-sm sm:text-base font-bold text-[#241a12] mt-0.5">
                                {entry.stats.speed}
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] font-bold text-[#725a45]">Base Attack</div>
                              <div className="font-display text-sm sm:text-base font-bold text-[#9c3f26] mt-0.5">
                                {entry.stats.damage} DMG
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] font-bold text-[#725a45]">Combat Role</div>
                              <div className="font-display text-sm sm:text-base font-bold text-[#164268] mt-0.5">
                                {entry.stats.role}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#725a45]">
                              <span>{entry.actLabel}</span>
                              <span className="text-[#9c3f26]">{entry.source}</span>
                            </div>
                            <p className="text-xs sm:text-sm text-[#3c2d20] leading-relaxed">
                              {entry.lore}
                            </p>
                            <p className="text-xs sm:text-sm text-[#4a3728] leading-relaxed">
                              {entry.extendedLore}
                            </p>
                            <p className="text-xs text-[#5c4836]">
                              <strong className="text-[#241a12]">Lineage:</strong> {entry.origin}
                            </p>
                          </div>

                          <div className="pt-4 border-t border-[#b59461]/45">
                            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#241a12] mb-3">
                              <Swords className="w-4 h-4 text-[#9c3f26]" />
                              <span>Exploitable Weaknesses</span>
                            </div>
                            <div className="space-y-3">
                              {entry.weaknesses.map((w) => (
                                <div key={w.label}>
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-bold text-[#241a12]">{w.label}</span>
                                    <span className="font-bold text-[#164268] tabular-nums">
                                      {w.bonusText} ({w.rating}/5)
                                    </span>
                                  </div>
                                  <div className="mt-1 h-2 rounded-full bg-[#241a12]/12 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-gradient-to-r from-[#164268] to-[#0ea5e9]"
                                      style={{ width: `${(w.rating / 5) * 100}%` }}
                                    />
                                  </div>
                                  <p className="mt-1 text-xs text-[#5c4836] leading-snug">{w.note}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="pt-4 border-t border-[#b59461]/45 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#241a12]">
                                <Crosshair className="w-4 h-4 text-[#164268]" />
                                <span>Weakness Field Guide</span>
                              </div>
                              {ownedCounter !== null && (
                                <span
                                  className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                                    ownedCounter ? 'text-[#15803d]' : 'text-[#725a45]'
                                  }`}
                                >
                                  {ownedCounter ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      Recommended Counter Active
                                    </>
                                  ) : (
                                    <>
                                      <Sparkles className="w-3.5 h-3.5 text-[#9c3f26]" />
                                      Unlockable Counter Available
                                    </>
                                  )}
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                              <div className="rounded-xl p-3 bg-[#faf4e7]/85 border border-[#b59461]/55">
                                <div className="flex items-center gap-1.5 font-bold text-[#164268] mb-1">
                                  <Compass className="w-3.5 h-3.5 shrink-0" />
                                  <span>Best Opening Window</span>
                                </div>
                                <p className="text-[#3c2d20] leading-relaxed">
                                  {entry.weaknessGuide.openingWindow}
                                </p>
                              </div>

                              <div className="rounded-xl p-3 bg-[#faf4e7]/85 border border-[#b59461]/55">
                                <div className="flex items-center gap-1.5 font-bold text-[#9c3f26] mb-1">
                                  <Swords className="w-3.5 h-3.5 shrink-0" />
                                  <span>Primary Counter</span>
                                </div>
                                <p className="text-[#3c2d20] leading-relaxed">
                                  {entry.weaknessGuide.primaryCounter}
                                </p>
                              </div>

                              <div className="rounded-xl p-3 bg-[#faf4e7]/85 border border-[#b59461]/55">
                                <div className="flex items-center gap-1.5 font-bold text-[#15803d] mb-1">
                                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                  <span>Recommended Loadout</span>
                                </div>
                                <p className="text-[#3c2d20] leading-relaxed">
                                  {entry.weaknessGuide.recommendedLoadout}
                                </p>
                              </div>

                              <div className="rounded-xl p-3 bg-[#faf4e7]/85 border border-[#b59461]/55">
                                <div className="flex items-center gap-1.5 font-bold text-[#7a2d19] mb-1">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span>Avoid This Mistake</span>
                                </div>
                                <p className="text-[#3c2d20] leading-relaxed">
                                  {entry.weaknessGuide.avoidMistake}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-[#b59461]/45 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                            <div>
                              <div className="font-bold text-[#241a12] mb-1.5">Signature Attacks</div>
                              <ul className="space-y-1 text-[#4a3728] leading-snug">
                                {entry.signatureMoves.map((m) => (
                                  <li key={m}>· {m}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <div className="flex items-center gap-1 font-bold text-[#7a2d19] mb-1.5">
                                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                                <span>Resistances & Hazards</span>
                              </div>
                              <ul className="space-y-1 text-[#4a3728] leading-snug">
                                {entry.resistances.map((r) => (
                                  <li key={r}>· {r}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="p-5 sm:p-7 space-y-4 text-[#4a3728]">
                          <div className="flex items-start gap-3.5">
                            <div className="w-11 h-11 rounded-lg bg-[#e7dac2] border border-[#b59461] flex items-center justify-center shrink-0">
                              <Lock className="w-5 h-5 text-[#7a2d19]" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-display text-lg font-bold text-[#241a12]">
                                Lore & Weakness Guide Locked
                              </h3>
                              <p className="mt-1 text-xs sm:text-sm text-[#4a3728] leading-relaxed">
                                Defeat <strong>{entry.name}</strong> at {entry.location} ({entry.actLabel}) to unlock their full combat profile, mythological chronicle, and step-by-step weakness guide.
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 pt-2">
                            <button
                              type="button"
                              onClick={() => setRevealAll(true)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#faf4e7] border border-[#b59461] text-xs font-bold text-[#164268] hover:bg-[#efe2ca] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Reveal All Lore
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="px-4 sm:px-6 py-3 bg-[#e7dac2]/95 border-t border-[#b59461] flex flex-wrap items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-2">
                        {bestiaryItems.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const prevIdx =
                                  (activeIndex - 1 + bestiaryItems.length) % bestiaryItems.length;
                                setOpenFoeId(bestiaryItems[prevIdx].id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#faf4e7] border border-[#b59461] text-xs font-bold text-[#241a12] hover:bg-[#efe2ca] cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              Prev
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const nextIdx = (activeIndex + 1) % bestiaryItems.length;
                                setOpenFoeId(bestiaryItems[nextIdx].id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#faf4e7] border border-[#b59461] text-xs font-bold text-[#241a12] hover:bg-[#efe2ca] cursor-pointer"
                            >
                              Next
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {onJumpToChapter && firstChapter && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenFoeId(null);
                              onJumpToChapter(firstChapter.id);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bronze-btn text-xs font-bold cursor-pointer"
                          >
                            <Map className="w-3.5 h-3.5" />
                            {isDefeated ? 'Replay on Map' : 'View on Map'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setOpenFoeId(null)}
                          className="px-3 py-1.5 rounded-lg bg-[#241a12] text-[#faf4e7] text-xs font-bold cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="mt-4 rounded-xl sm:rounded-2xl marble-panel p-3.5 sm:p-5 flex flex-col lg:flex-row items-center gap-5">
            <div className="grid grid-cols-3 gap-2 w-full lg:w-[370px] shrink-0">
              {[
                { sprite: 'young_zeus' as const, label: 'Young Zeus' },
                { sprite: 'king_zeus' as const, label: 'King of Olympus' },
                { sprite: 'hercules' as const, label: 'Hercules' },
              ].map((item) => {
                const art = getCharacterArt(item.sprite);
                return (
                  <div
                    key={item.sprite}
                    className="relative aspect-[3/4] rounded-lg overflow-hidden border-2 border-[#6b4310] bg-[#1b2c46] shadow-md"
                  >
                    {art && (
                      <img
                        src={art.url}
                        alt={item.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        style={{ objectPosition: art.objectPosition }}
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#140d07]/90 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-1.5 inset-x-1 text-center font-display text-[10px] font-bold text-[#fde68a] truncate">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div>
              <p className="text-xs font-bold text-[#9c3f26]">Illustrated Cast</p>
              <h2 className="font-display text-2xl font-bold text-[#241a12] mt-1">
                Every Legend in One Graphic-Novel Style
              </h2>
              <p className="mt-2 text-sm text-[#4a3728] leading-relaxed">
                Every god, Titan, ally, hero, and legendary monster across all six acts shares a single bold-ink, cel-shaded Ancient Greek illustration style—carried consistently across Story scenes, Boss Intros, the Bestiary, Olympus Hub, and the Greece Map.
              </p>
              <p className="mt-3 text-xs font-semibold text-[#725a45]">
                Sources noted per entry: Apollodorus (Library), Hesiod (Theogony), Homer (Odyssey), tradition, or game invention.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#e7dac2] border border-[#b59461]">
              {[
                { id: 'all' as const, label: `All (${CODEX_ENTRIES.length})` },
                { id: 'gods' as const, label: 'Gods' },
                { id: 'heroes' as const, label: 'Heroes' },
                { id: 'monsters' as const, label: 'Monsters' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setLoreCategory(cat.id)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    loreCategory === cat.id
                      ? 'bg-[#241a12] text-[#faf4e7]'
                      : 'text-[#4a3728] hover:text-[#241a12]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <span className="text-xs font-semibold text-[#725a45] tabular-nums">
              Showing {items.length} entries
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((entry) => {
              const charArt = getCharacterArt(entry.sprite);
              return (
                <article key={entry.id} className="rounded-xl marble-panel overflow-hidden flex flex-col justify-between">
                  <div>
                    {charArt ? (
                      <div
                        className="relative h-48 sm:h-52 w-full overflow-hidden flex items-end"
                        style={{
                          background: `radial-gradient(circle at 50% 35%, ${entry.accent}cc 0%, #1a120b 75%)`,
                        }}
                      >
                        <img
                          src={charArt.url}
                          alt={entry.name}
                          referrerPolicy="no-referrer"
                          className={`absolute inset-0 w-full h-full object-cover ${charArt.filterClass ?? ''}`}
                          style={{ objectPosition: charArt.objectPosition }}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#140d07]/92 via-[#140d07]/18 to-transparent"
                        />
                        <div className="relative z-10 p-3.5 w-full">
                          <div className="text-[10px] font-bold text-[#fde68a]">
                            {entry.source} · {entry.category === 'gods' ? 'Divine' : entry.category === 'heroes' ? 'Hero' : 'Beast'}
                          </div>
                          <h3 className="font-display text-lg font-bold text-[#fbf6ec] leading-tight">
                            {entry.name}
                          </h3>
                          <p className="text-xs font-semibold text-[#f3ead8]/90">{entry.role}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 p-4 pb-0">
                        <VectorPortrait
                          sprite={entry.sprite}
                          size={68}
                          bg={entry.accent}
                          accentRings
                          className="border-2 border-[#6b4310]"
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-[#725a45]">
                            {entry.source} · {entry.category === 'gods' ? 'Divine' : entry.category === 'heroes' ? 'Hero' : 'Beast'}
                          </div>
                          <h3 className="font-display text-base font-bold text-[#241a12] mt-0.5 leading-tight">
                            {entry.name}
                          </h3>
                          <p className="text-xs font-semibold text-[#9c3f26] mt-0.5">{entry.role}</p>
                        </div>
                      </div>
                    )}
                    <p className="p-4 pb-0 text-xs sm:text-sm text-[#3c2d20] leading-relaxed">{entry.description}</p>
                  </div>

                  <div className="m-4 mb-4 pt-2.5 border-t border-[#b59461]/45 space-y-1.5 text-xs text-[#4a3728]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="truncate">
                          <span className="font-bold text-[#241a12]">Powers:</span> {entry.powers}
                        </div>
                        <div className="truncate">
                          <span className="font-bold text-[#241a12]">Weapon:</span> {entry.weapon}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={
                          Boolean(progress?.muted) &&
                          !(narratingId === entry.id && narrateStatus === 'playing')
                        }
                        onClick={() =>
                          handleToggleNarrate(
                            entry.id,
                            `${entry.name}, ${entry.role}. ${entry.description} Powers: ${entry.powers} Weapon: ${entry.weapon}`,
                            entry.name,
                            entry.sprite
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#faf4e7] border border-[#b59461] font-bold text-[#164268] hover:bg-[#efe2ca] disabled:opacity-50 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {narratingId === entry.id && narrateStatus === 'playing' ? (
                          <>
                            <Square className="w-3 h-3 text-[#9c3f26] fill-current" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2
                              className={`w-3.5 h-3.5 ${
                                narratingId === entry.id && narrateStatus === 'loading'
                                  ? 'text-[#9c3f26] animate-pulse'
                                  : ''
                              }`}
                            />
                            <span>
                              {narratingId === entry.id && narrateStatus === 'loading'
                                ? 'Loading…'
                                : 'Listen'}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                    {narratingId === entry.id && narrateError && (
                      <p className="text-[11px] font-medium text-[#9c3f26] leading-snug">
                        {narrateError}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
