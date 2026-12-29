import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, BookOpen, HelpCircle, Map, Mountain, Play, RotateCcw, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { CodexView } from './components/CodexView';
import { CombatView } from './components/CombatView';
import { DialogueOverlay } from './components/DialogueOverlay';
import { GreeceMap } from './components/GreeceMap';
import { OlympusHub, type HubTab } from './components/OlympusHub';
import { PantheonView } from './components/PantheonView';
import { VectorPortrait } from './components/VectorPortrait';
import { VictoryCelebration } from './components/VictoryCelebration';
import { ART_ASSETS, CHARACTER_PORTRAIT_ART, getStorySceneMood, getStorySceneUrl } from './game/assets';
import { ambient, resolveAmbientRegion } from './game/ambientAudio';
import { sound } from './game/audio';
import { warmVoiceCache } from './game/voicePlayer';
import { CHAPTERS } from './game/data/chapters';
import { MASTERY_PERKS, type MasteryPerk } from './game/data/mastery';
import type { MinorRelicDef } from './game/data/minorRelics';
import { BLESSINGS, RELICS } from './game/data/upgrades';
import {
  applyChapterReward,
  applyMinorRelicLoadout,
  clearProgress,
  loadProgress,
  OFFERING_AMBR_COST,
  OFFERING_DEVOTION_GAIN,
  refundMasteryPerks,
  replaceMinorRelicSlot,
  saveMinorRelicLoadout,
  saveProgress,
  toggleEquipMinorRelic,
  unlockMasteryPerk,
  unlockMinorRelic,
  upgradeCost,
  upgradeMinorRelic,
} from './game/storage';
import type {
  BlessingId,
  ChapterDef,
  GameScreen,
  MinorRelicId,
  PantheonDeityId,
  ProgressState,
  RelicId,
  StyxOathId,
} from './game/types';

interface SummaryState {
  chapter: ChapterDef;
  outcome: 'victory' | 'defeat';
  ambrosiaGained: number;
  firstClear: boolean;
  newBlessings: BlessingId[];
  newRelics: RelicId[];
  devotionNote?: string;
  objectiveCompleted?: { title: string; rewardAmbrosia: number };
}

export default function App() {
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [olympusTab, setOlympusTab] = useState<HubTab>('home');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('crete');
  const [activeChapter, setActiveChapter] = useState<ChapterDef | null>(null);
  const [dialoguePhase, setDialoguePhase] = useState<'intro' | 'outro'>('intro');
  const [summary, setSummary] = useState<SummaryState | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [showControls, setShowControls] = useState(false);

  useEffect(() => {
    ambient.bindGestureUnlock();
  }, []);

  useEffect(() => {
    warmVoiceCache();
  }, []);

  useEffect(() => {
    sound.setMuted(progress.muted);
    ambient.setMuted(progress.muted);
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    const region = resolveAmbientRegion(screen, activeChapter?.theme);
    ambient.setRegion(region, screen === 'COMBAT');
  }, [screen, activeChapter]);

  // Default to the first un-cleared combat chapter (Crete immediately!)
  const nextAvailableChapter = useMemo(() => {
    return (
      CHAPTERS.find(
        (c) =>
          c.objective !== 'cutscene' &&
          !progress.completedIds.includes(c.id) &&
          (!c.requiresId || progress.completedIds.includes(c.requiresId))
      ) ??
      CHAPTERS.find((c) => c.id === 'crete') ??
      CHAPTERS[0]
    );
  }, [progress.completedIds]);

  const toggleMute = () => {
    setProgress((p) => ({ ...p, muted: !p.muted }));
  };

  // Automatically play each chapter's intro story before entering battle
  const handleEnterChapter = useCallback((chapter: ChapterDef) => {
    sound.playUiClick();
    setActiveChapter(chapter);
    setSelectedChapterId(chapter.id);
    setSummary(null);
    setShowSummary(false);
    if (chapter.introDialogue.length > 0) {
      setDialoguePhase('intro');
      setScreen('DIALOGUE');
    } else {
      setScreen('COMBAT');
    }
  }, []);

  const completeCutsceneChapter = (chapter: ChapterDef) => {
    setProgress((prev) => {
      const res = applyChapterReward(prev, chapter.id, chapter.reward);
      const patron = prev.patronDeity;
      const gain = (res.next.pantheonDevotion?.[patron] ?? 0) - (prev.pantheonDevotion?.[patron] ?? 0);
      const patronLabel = patron.charAt(0).toUpperCase() + patron.slice(1);
      setSummary({
        chapter,
        outcome: 'victory',
        ambrosiaGained: res.firstClear
          ? chapter.reward.ambrosia
          : Math.round(chapter.reward.ambrosia * 0.4),
        firstClear: res.firstClear,
        newBlessings: res.newBlessings,
        newRelics: res.newRelics,
        devotionNote: gain > 0 ? `${patronLabel} +${gain}` : undefined,
      });
      return res.next;
    });
    setShowSummary(true);
    sound.playVictory();
    setScreen('MAP');
  };

  const handleDialogueComplete = () => {
    if (!activeChapter) {
      setScreen('MAP');
      return;
    }
    if (dialoguePhase === 'intro') {
      if (activeChapter.objective === 'cutscene') {
        completeCutsceneChapter(activeChapter);
      } else {
        setScreen('COMBAT');
      }
    } else {
      setScreen('MAP');
      if (summary && summary.chapter.id === activeChapter.id) {
        setShowSummary(true);
      }
    }
  };

  const handleCombatOutcome = useCallback(
    (
      outcome: 'victory' | 'defeat',
      bonusAmbrosia = 0,
      objectiveResult?: { title: string; rewardAmbrosia: number }
    ) => {
      if (!activeChapter) return;
      if (outcome === 'victory') {
        setProgress((prev) => {
          const res = applyChapterReward(prev, activeChapter.id, activeChapter.reward);
          const totalGain =
            (res.firstClear
              ? activeChapter.reward.ambrosia
              : Math.round(activeChapter.reward.ambrosia * 0.4)) + bonusAmbrosia;
          const patron = prev.patronDeity;
          const gain = (res.next.pantheonDevotion?.[patron] ?? 0) - (prev.pantheonDevotion?.[patron] ?? 0);
          const patronLabel = patron.charAt(0).toUpperCase() + patron.slice(1);
          setSummary({
            chapter: activeChapter,
            outcome: 'victory',
            ambrosiaGained: totalGain,
            firstClear: res.firstClear,
            newBlessings: res.newBlessings,
            newRelics: res.newRelics,
            devotionNote: gain > 0 ? `${patronLabel} +${gain}` : undefined,
            objectiveCompleted: objectiveResult,
          });
          return {
            ...res.next,
            ambrosia: res.next.ambrosia + bonusAmbrosia,
          };
        });
        if (activeChapter.outroDialogue.length > 0) {
          setShowSummary(false);
          setDialoguePhase('outro');
          setScreen('DIALOGUE');
        } else {
          setShowSummary(true);
        }
      } else {
        setProgress((prev) => ({ ...prev, ambrosia: prev.ambrosia + bonusAmbrosia }));
        setSummary({
          chapter: activeChapter,
          outcome: 'defeat',
          ambrosiaGained: bonusAmbrosia,
          firstClear: false,
          newBlessings: [],
          newRelics: [],
        });
        setShowSummary(true);
      }
    },
    [activeChapter]
  );

  const handleUpgrade = (stat: 'weaponRank' | 'healthRank' | 'energyRank') => {
    setProgress((prev) => {
      const rank = prev[stat];
      const cost = upgradeCost(rank);
      if (rank >= 5 || prev.ambrosia < cost) return prev;
      sound.playShieldReflect();
      return { ...prev, ambrosia: prev.ambrosia - cost, [stat]: rank + 1 };
    });
  };

  const handleSelectOath = (oath: StyxOathId) => {
    sound.playUiClick();
    setProgress((prev) => ({ ...prev, activeOath: oath }));
  };

  const handleOfferAmbrosia = (deityId: PantheonDeityId) => {
    setProgress((prev) => {
      const current = prev.pantheonDevotion?.[deityId] ?? 0;
      if (current >= 100 || prev.ambrosia < OFFERING_AMBR_COST) return prev;
      return {
        ...prev,
        ambrosia: prev.ambrosia - OFFERING_AMBR_COST,
        pantheonDevotion: {
          ...prev.pantheonDevotion,
          [deityId]: Math.min(100, current + OFFERING_DEVOTION_GAIN),
        },
      };
    });
  };

  const handleSelectPatron = (deityId: PantheonDeityId) => {
    setProgress((prev) => ({ ...prev, patronDeity: deityId }));
  };

  const handleUnlockMastery = (perk: MasteryPerk) => {
    setProgress((prev) => {
      const res = unlockMasteryPerk(prev, perk);
      if (!res.success) return prev;
      return res.next;
    });
  };

  const handleRefundMastery = () => {
    setProgress((prev) => refundMasteryPerks(prev, MASTERY_PERKS));
  };

  const handleUnlockMinorRelic = (relic: MinorRelicDef) => {
    setProgress((prev) => {
      const res = unlockMinorRelic(prev, relic);
      if (!res.success) return prev;
      sound.playShieldReflect();
      return res.next;
    });
  };

  const handleToggleEquipMinorRelic = (id: MinorRelicId) => {
    sound.playUiClick();
    setProgress((prev) => toggleEquipMinorRelic(prev, id));
  };

  const handleUpgradeMinorRelic = (id: MinorRelicId) => {
    setProgress((prev) => {
      const res = upgradeMinorRelic(prev, id);
      if (!res.success) return prev;
      sound.playShieldReflect();
      return res.next;
    });
  };

  const handleReplaceMinorRelicSlot = (slotIndex: number, id: MinorRelicId) => {
    sound.playUiClick();
    setProgress((prev) => replaceMinorRelicSlot(prev, slotIndex, id));
  };

  const handleApplyRelicLoadout = (relicIds: MinorRelicId[]) => {
    sound.playShieldReflect();
    setProgress((prev) => applyMinorRelicLoadout(prev, relicIds));
  };

  const handleSaveRelicLoadout = (slotId: string, name: string, relicIds: MinorRelicId[]) => {
    sound.playUiClick();
    setProgress((prev) => saveMinorRelicLoadout(prev, slotId, name, relicIds));
  };

  const handleResetSave = () => {
    sound.playUiClick();
    const fresh = clearProgress();
    setProgress(fresh);
    setSelectedChapterId('crete');
    setSummary(null);
    setShowSummary(false);
  };

  const goAfterSummary = (dest: 'map' | 'olympus' | 'replay') => {
    const ch = summary?.chapter;
    setSummary(null);
    setShowSummary(false);
    if (dest === 'replay' && ch) {
      sound.playUiClick();
      setActiveChapter(ch);
      setSelectedChapterId(ch.id);
      setScreen('COMBAT');
    } else if (dest === 'olympus') {
      setOlympusTab('home');
      setScreen('OLYMPUS');
    } else {
      setSelectedChapterId(nextAvailableChapter.id);
      setScreen('MAP');
    }
  };

  const isNewPlayer = progress.completedIds.length === 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#f3ead8] text-[#241a12]">
      {/* Slim Marble & Greek Key Header */}
      <header className="sticky top-0 z-20 bg-[#faf4e7]/96 backdrop-blur shadow-sm">
        <div className="h-[48px] sm:h-[56px] flex items-center justify-between gap-4 px-3 sm:px-6 max-w-[1360px] mx-auto">
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              setScreen('TITLE');
            }}
            className="font-display text-base sm:text-xl font-bold tracking-wide text-[#241a12] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Age of Gods
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-bold text-[#4a3728]" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => setScreen('MAP')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                screen === 'MAP' ? 'text-[#9c3f26] underline underline-offset-4' : 'hover:text-[#9c3f26]'
              }`}
            >
              Map
            </button>
            <button
              type="button"
              onClick={() => {
                setOlympusTab('home');
                setScreen('OLYMPUS');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                screen === 'OLYMPUS' || screen === 'PANTHEON'
                  ? 'text-[#9c3f26] underline underline-offset-4'
                  : 'hover:text-[#9c3f26]'
              }`}
            >
              Olympus
            </button>
            <button
              type="button"
              onClick={() => setScreen('CODEX')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                screen === 'CODEX' ? 'text-[#9c3f26] underline underline-offset-4' : 'hover:text-[#9c3f26]'
              }`}
            >
              Codex
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowControls(true)}
              aria-label="Controls guide"
              className="hidden sm:inline-flex p-1.5 rounded-lg text-[#4a3728] hover:text-[#9c3f26] hover:bg-[#e7dac2] transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={progress.muted ? 'Unmute audio' : 'Mute audio'}
              className="p-1.5 rounded-lg text-[#4a3728] hover:text-[#9c3f26] hover:bg-[#e7dac2] transition-colors cursor-pointer"
            >
              {progress.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => handleEnterChapter(nextAvailableChapter)}
              className="px-3.5 py-1.5 rounded-lg bronze-btn text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isNewPlayer ? 'Play' : 'Continue'}
            </button>
          </div>
        </div>
        <div className="greek-key-strip" aria-hidden="true" />
      </header>

      {/* Main Screen */}
      <main className="flex-1">
        {screen === 'TITLE' && (
          <section
            className="relative min-h-[calc(100vh-111px)] sm:min-h-[calc(100vh-66px)] w-full flex items-center bg-cover bg-center pb-16 md:pb-0"
            style={{ backgroundImage: `url(${ART_ASSETS.heroTemple})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-b sm:bg-gradient-to-r from-[#1f160d]/84 via-[#1f160d]/55 to-[#1f160d]/20" />

            <div className="relative z-10 max-w-[1160px] mx-auto w-full px-4 sm:px-6 py-5 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-center">
              <div className="lg:col-span-6 text-center sm:text-left">
                <p className="text-[11px] sm:text-xs font-bold text-[#fde68a] tabular-nums">
                  {isNewPlayer
                    ? 'Six mythological acts · Zeus to Jason'
                    : `${progress.completedIds.length} of ${CHAPTERS.length} cleared · ${progress.ambrosia} Ambrosia`}
                </p>
                <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#fbf6ec] leading-[1.08] mt-2 drop-shadow-md">
                  Age of Gods
                </h1>
                <p className="mt-3 text-xs sm:text-base text-[#f3ead8] leading-relaxed max-w-md mx-auto sm:mx-0">
                  {isNewPlayer
                    ? 'Begin your legend on Crete as young Zeus. Battle Titans and monsters across Ancient Greece and grow stronger in Olympus as you go.'
                    : `Next chapter: ${nextAvailableChapter.title} (${nextAvailableChapter.location}) as ${nextAvailableChapter.heroName}.`}
                </p>

                <div className="mt-5 sm:mt-6 flex items-center justify-center sm:justify-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleEnterChapter(nextAvailableChapter)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bronze-btn text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4" />
                    {isNewPlayer ? 'Start Adventure' : 'Continue'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('MAP')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#faf4e7]/92 text-[#241a12] text-xs sm:text-sm font-bold border-2 border-[#b59461] cursor-pointer whitespace-nowrap"
                  >
                    <Map className="w-4 h-4 text-[#9c3f26]" /> Choose Chapter
                  </button>
                </div>
              </div>

              {/* Three Eras of Zeus — Illustrated Graphic-Novel Cards */}
              <div className="lg:col-span-6 grid grid-cols-3 gap-2 sm:gap-3.5 items-stretch max-w-[380px] sm:max-w-none mx-auto w-full">
                {[
                  { sprite: 'young_zeus' as const, label: 'Young Zeus', era: 'Crete', bg: '#1b4d3e', pos: '50% 18%' },
                  { sprite: 'king_zeus' as const, label: 'King Zeus', era: 'Titan War', bg: '#164268', pos: '50% 16%' },
                  { sprite: 'hercules' as const, label: 'Hercules', era: 'Age of Heroes', bg: '#7c2d12', pos: '50% 18%' },
                ].map((card) => {
                  const portraitUrl = CHARACTER_PORTRAIT_ART[card.sprite];
                  return (
                    <button
                      key={card.sprite}
                      type="button"
                      onClick={() => handleEnterChapter(nextAvailableChapter)}
                      className="group relative rounded-xl sm:rounded-2xl overflow-hidden border-2 border-[#e5b23c] shadow-xl flex flex-col justify-end aspect-[3/4] hover:-translate-y-1 transition cursor-pointer"
                      style={{ backgroundColor: card.bg }}
                    >
                      {portraitUrl ? (
                        <img
                          src={portraitUrl}
                          alt={card.label}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          style={{ objectPosition: card.pos }}
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center p-1 sm:p-2">
                          <VectorPortrait
                            sprite={card.sprite}
                            size={112}
                            bg="transparent"
                            className="border-0 rounded-none w-[74px] sm:w-[112px] h-auto"
                          />
                        </div>
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#120c07]/95 via-[#120c07]/25 to-transparent"
                      />
                      <div className="relative z-10 p-2 sm:p-3 text-center">
                        <div className="font-display text-[11px] sm:text-sm font-bold text-[#fbf6ec] leading-tight">
                          {card.label}
                        </div>
                        <div className="text-[10px] font-semibold text-[#fde68a]">{card.era}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {screen === 'MAP' && (
          <GreeceMap
            progress={progress}
            selectedId={selectedChapterId}
            onSelect={setSelectedChapterId}
            onStartChapter={handleEnterChapter}
            onOpenOlympus={() => setScreen('OLYMPUS')}
          />
        )}

        {screen === 'OLYMPUS' && (
          <OlympusHub
            key={olympusTab}
            initialTab={olympusTab}
            progress={progress}
            onUpgrade={handleUpgrade}
            onSelectOath={handleSelectOath}
            onResetSave={handleResetSave}
            onUnlockMastery={handleUnlockMastery}
            onRefundMastery={handleRefundMastery}
            onOfferAmbrosia={handleOfferAmbrosia}
            onSelectPatron={handleSelectPatron}
            onUnlockMinorRelic={handleUnlockMinorRelic}
            onUpgradeMinorRelic={handleUpgradeMinorRelic}
            onToggleEquipMinorRelic={handleToggleEquipMinorRelic}
            onReplaceMinorRelicSlot={handleReplaceMinorRelicSlot}
            onApplyRelicLoadout={handleApplyRelicLoadout}
            onSaveRelicLoadout={handleSaveRelicLoadout}
            onJumpToChapter={(chapterId) => {
              setSelectedChapterId(chapterId);
              setScreen('MAP');
            }}
            onBackToMap={() => setScreen('MAP')}
          />
        )}

        {screen === 'PANTHEON' && (
          <PantheonView
            progress={progress}
            onOfferAmbrosia={handleOfferAmbrosia}
            onSelectPatron={handleSelectPatron}
            onJumpToChapter={(chapterId) => {
              setSelectedChapterId(chapterId);
              setScreen('MAP');
            }}
            onBackToMap={() => setScreen('MAP')}
          />
        )}

        {screen === 'CODEX' && (
          <CodexView
            completedIds={progress.completedIds}
            progress={progress}
            onJumpToChapter={(chapterId) => {
              setSelectedChapterId(chapterId);
              setScreen('MAP');
            }}
          />
        )}

        {screen === 'DIALOGUE' && activeChapter && (
          <DialogueOverlay
            title={activeChapter.title}
            subtitle={`${activeChapter.actLabel} · ${activeChapter.location}`}
            lines={dialoguePhase === 'intro' ? activeChapter.introDialogue : activeChapter.outroDialogue}
            bgImage={getStorySceneUrl(activeChapter.id)}
            mood={getStorySceneMood(activeChapter.id)}
            muted={progress.muted}
            onToggleMute={toggleMute}
            actionLabel={
              dialoguePhase === 'intro'
                ? activeChapter.objective === 'cutscene'
                  ? 'Claim Reward'
                  : 'Enter Battle'
                : summary && summary.chapter.id === activeChapter.id
                  ? 'View Rewards'
                  : 'Return to Map'
            }
            onComplete={handleDialogueComplete}
          />
        )}

        {screen === 'COMBAT' && activeChapter && (
          <CombatView
            chapter={activeChapter}
            progress={progress}
            onExit={() => setScreen('MAP')}
            onToggleMute={toggleMute}
            onOutcome={handleCombatOutcome}
          />
        )}
      </main>

      {/* Victory / Defeat Marble Modal */}
      {summary && showSummary && (
        <>
          {summary.outcome === 'victory' && <VictoryCelebration key={summary.chapter.id} />}
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#1a120b]/65 backdrop-blur-sm px-4"
            role="dialog"
            aria-modal="true"
          >
            <div
              className={`w-full max-w-md rounded-2xl marble-panel p-6 ${
                summary.outcome === 'victory'
                  ? 'victory-card-pop border-[#e5b23c] shadow-[0_24px_64px_rgba(0,0,0,0.65),0_0_40px_rgba(229,178,60,0.3)]'
                  : ''
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`relative w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    summary.outcome === 'victory'
                      ? 'bg-gradient-to-br from-[#fef08a]/55 via-[#e5b23c]/35 to-[#b45309]/25 text-[#7a4b0b] ring-2 ring-[#e5b23c]/80 shadow-[0_0_18px_rgba(229,178,60,0.4)]'
                      : 'bg-[#9c3f26]/20 text-[#9c3f26]'
                  }`}
                >
                  {summary.outcome === 'victory' ? (
                    <>
                      <Award className="w-6 h-6 relative z-10" />
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 48 48"
                        className="absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] text-[#d97706] pointer-events-none"
                        fill="currentColor"
                      >
                        <path d="M11 33c-3.5-4.5-4-11.5-1.2-17.2 1.2 2.4 2.1 5 2 7.8-.2 3-.9 6.2-.8 9.4Zm2.2 3.8c-2.8-1.6-4.7-4.4-5.4-7.6 2.1 1.1 3.7 2.8 4.8 4.9.4.8.6 1.7.6 2.7ZM37 33c3.5-4.5 4-11.5 1.2-17.2-1.2 2.4-2.1 5-2 7.8.2 3 .9 6.2.8 9.4Zm-2.2 3.8c2.8-1.6 4.7-4.4 5.4-7.6-2.1 1.1-3.7 2.8-4.8 4.9-.4.8-.6 1.7-.6 2.7Z" />
                      </svg>
                    </>
                  ) : (
                    <RotateCcw className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#725a45]">{summary.chapter.location}</p>
                  <h2 className="font-display text-2xl font-bold text-[#241a12]">
                    {summary.outcome === 'victory' ? 'Victory!' : 'Defeated'}
                  </h2>
                </div>
              </div>

            {summary.outcome === 'victory' ? (
              <div className="mt-5 space-y-3 text-sm text-[#3c2d20]">
                <div className="flex items-center justify-between py-2 border-b border-[#b59461]/50">
                  <span className="text-[#725a45] font-semibold">Ambrosia Earned</span>
                  <span className="font-bold text-[#8a5d0e] tabular-nums">+{summary.ambrosiaGained}</span>
                </div>
                {summary.devotionNote && (
                  <div className="flex items-center justify-between py-2 border-b border-[#b59461]/50">
                    <span className="text-[#725a45] font-semibold">Patron Devotion</span>
                    <span className="font-bold text-[#164268] tabular-nums">{summary.devotionNote}</span>
                  </div>
                )}
                {summary.objectiveCompleted && (
                  <div className="flex items-center justify-between py-2 border-b border-[#b59461]/50 gap-3">
                    <span className="text-[#15803d] font-semibold truncate">
                      Objective: {summary.objectiveCompleted.title}
                    </span>
                    <span className="font-bold text-[#8a5d0e] tabular-nums shrink-0">
                      +{summary.objectiveCompleted.rewardAmbrosia} incl.
                    </span>
                  </div>
                )}
                {summary.newBlessings.map((bid) => {
                  const b = BLESSINGS.find((item) => item.id === bid);
                  if (!b) return null;
                  return (
                    <div key={bid} className="flex items-center gap-2 text-[#164268] font-medium">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>
                        New Blessing: <strong>{b.god}’s {b.label}</strong>
                      </span>
                    </div>
                  );
                })}
                {summary.newRelics.map((rid) => {
                  const r = RELICS.find((item) => item.id === rid);
                  if (!r) return null;
                  return (
                    <div key={rid} className="flex items-center gap-2 text-[#9c3f26] font-medium">
                      <Award className="w-4 h-4 shrink-0" />
                      <span>
                        Relic Claimed: <strong>{r.label}</strong>
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#4a3728] leading-relaxed">
                Smash clay amphorae for health orbs, dodge warning lanes with Shift, and open the Ability Wheel with Space!
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-2.5">
              {summary.outcome === 'victory' ? (
                <>
                  <button
                    type="button"
                    onClick={() => goAfterSummary('map')}
                    className="flex-1 py-2.5 px-4 rounded-lg bronze-btn text-sm font-bold cursor-pointer whitespace-nowrap"
                  >
                    Next Chapter
                  </button>
                  <button
                    type="button"
                    onClick={() => goAfterSummary('olympus')}
                    className="py-2.5 px-4 rounded-lg bg-[#164268] text-[#fbf6ec] text-sm font-bold cursor-pointer whitespace-nowrap"
                  >
                    Olympus
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => goAfterSummary('replay')}
                    className="flex-1 py-2.5 px-4 rounded-lg bronze-btn text-sm font-bold cursor-pointer"
                  >
                    Fight Again
                  </button>
                  <button
                    type="button"
                    onClick={() => goAfterSummary('olympus')}
                    className="py-2.5 px-4 rounded-lg bg-[#164268] text-[#fbf6ec] text-sm font-bold cursor-pointer"
                  >
                    Upgrade
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        </>
      )}

      {/* Controls Guide Modal */}
      {showControls && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a120b]/65 backdrop-blur-sm px-4"
          onClick={() => setShowControls(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl marble-panel p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-bold text-[#241a12]">Controls</h2>
              <button
                type="button"
                onClick={() => setShowControls(false)}
                className="p-1.5 rounded-lg text-[#725a45] hover:text-[#241a12] cursor-pointer"
                aria-label="Close controls"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              {[
                ['WASD / Arrows', 'Move hero around the courtyard'],
                ['Click / J / Z', '3-hit weapon combo & break amphorae'],
                ['Shift / K', 'Dodge roll through attacks'],
                ['Space / Q / Right-Click', 'Pause & open Ability Wheel'],
                ['1, 2, 3, 4 / F', 'Cast powers or drink Healing Flask'],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center justify-between gap-4 py-2 border-b border-[#b59461]/40">
                  <span className="font-bold text-[#9c3f26] whitespace-nowrap">{key}</span>
                  <span className="text-[#4a3728] text-right">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Compact Mobile Bottom Tab Bar (Hidden during active combat and full-screen stories) */}
      {screen !== 'COMBAT' && screen !== 'DIALOGUE' && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-20 h-14 bg-[#faf4e7]/96 backdrop-blur border-t-2 border-[#b59461] grid grid-cols-4 items-center"
          aria-label="Mobile navigation"
        >
          {[
            { id: 'MAP' as const, label: 'Map', icon: Map },
            { id: 'OLYMPUS' as const, label: 'Olympus', icon: Mountain },
            { id: 'CODEX' as const, label: 'Codex', icon: BookOpen },
          ].map((item) => {
            const Icon = item.icon;
            const active = screen === item.id || (item.id === 'OLYMPUS' && screen === 'PANTHEON');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'OLYMPUS') setOlympusTab('home');
                  setScreen(item.id);
                }}
                className={`flex flex-col items-center justify-center h-full cursor-pointer ${
                  active ? 'text-[#9c3f26]' : 'text-[#5c4836]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold mt-0.5">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowControls(true)}
            className="flex flex-col items-center justify-center h-full text-[#5c4836] cursor-pointer"
          >
            <HelpCircle className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-0.5">Controls</span>
          </button>
        </nav>
      )}
    </div>
  );
}
