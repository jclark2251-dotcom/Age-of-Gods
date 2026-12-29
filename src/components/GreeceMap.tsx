import { Check, Lock, Play, Sparkles, Swords } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ART_ASSETS, getCharacterArt } from '../game/assets';
import { ACT_GROUPS, CHAPTERS } from '../game/data/chapters';
import type { ChapterDef, ProgressState } from '../game/types';
import { resolveWeatherPreset } from '../game/weather';
import { VectorPortrait } from './VectorPortrait';
import { WeatherOverlay } from './WeatherOverlay';

interface GreeceMapProps {
  progress: ProgressState;
  selectedId: string;
  onSelect: (id: string) => void;
  onStartChapter: (chapter: ChapterDef) => void;
  onOpenOlympus: () => void;
}

export function GreeceMap({
  progress,
  selectedId,
  onSelect,
  onStartChapter,
  onOpenOlympus,
}: GreeceMapProps) {
  const [actFilter, setActFilter] = useState<string>('all');

  const isUnlocked = (c: ChapterDef) => !c.requiresId || progress.completedIds.includes(c.requiresId);
  const isCompleted = (c: ChapterDef) => progress.completedIds.includes(c.id);

  const visibleChapters = useMemo(
    () => (actFilter === 'all' ? CHAPTERS : CHAPTERS.filter((c) => c.act === actFilter)),
    [actFilter]
  );

  const selected =
    CHAPTERS.find((c) => c.id === selectedId) ??
    CHAPTERS.find((c) => c.id === 'crete') ??
    CHAPTERS[0];

  const unlocked = isUnlocked(selected);
  const completed = isCompleted(selected);

  return (
    <div className="max-w-[1240px] mx-auto px-3 sm:px-6 py-3 sm:py-5 pb-20 md:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4 mb-3 sm:mb-5">
        <div>
          <p className="text-[11px] sm:text-xs font-bold text-[#9c3f26]">
            {progress.completedIds.length} of {CHAPTERS.length} cleared
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#241a12] leading-tight">
            Map of Ancient Greece
          </h1>
        </div>

        {/* Era Filter Bar (shown once the player has cleared their first chapter) */}
        {progress.completedIds.length > 0 && (
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#e7dac2] border border-[#b59461] overflow-x-auto max-w-full">
            {ACT_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setActFilter(g.id)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  actFilter === g.id
                    ? 'bg-[#9c3f26] text-[#fbf6ec]'
                    : 'text-[#4a3728] hover:text-[#241a12]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 items-stretch">
        {/* Illustrated Parchment Cartography Map with Bronze Medallion Pins */}
        <div className="lg:col-span-8 relative rounded-xl sm:rounded-2xl overflow-hidden border-2 sm:border-4 border-[#6b4310] shadow-xl bg-[#164268] aspect-[16/10] lg:aspect-auto">
          <img
            src={ART_ASSETS.mapGreece}
            alt="Illustrated Ancient Greek map of the Aegean Sea, Crete, and the Peloponnese"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover block"
          />

          <WeatherOverlay
            preset={resolveWeatherPreset(selected.theme)}
            theme={selected.theme}
            variant="contained"
            opacity={0.86}
          />

          <svg
            viewBox="0 0 1000 640"
            className="absolute inset-0 z-10 w-full h-full select-none"
            role="img"
            aria-label="Interactive chapter markers across Ancient Greece"
          >
            {/* Subtle dashed gold route */}
            <g fill="none" stroke="#6b4310" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.55">
              {CHAPTERS.slice(2).map((c, idx) => {
                const prev = CHAPTERS[idx + 1];
                return <line key={c.id} x1={prev.mapX} y1={prev.mapY} x2={c.mapX} y2={c.mapY} />;
              })}
            </g>

            {/* Mount Olympus Sanctuary Pin */}
            <g className="cursor-pointer" onClick={onOpenOlympus} role="button" aria-label="Open Mount Olympus">
              <circle cx="445" cy="118" r="24" fill="#e5b23c" opacity="0.35" />
              <circle cx="445" cy="118" r="18" fill="#164268" stroke="#e5b23c" strokeWidth="3.5" />
              <text x="445" y="123" textAnchor="middle" fill="#fbf6ec" fontSize="14" fontWeight="bold">
                ▲
              </text>
              <rect x="389" y="72" width="112" height="22" rx="6" fill="#241a12" opacity="0.86" />
              <text
                x="445"
                y="87"
                textAnchor="middle"
                fill="#fef3c7"
                fontSize="11.5"
                fontWeight="700"
                fontFamily="Cinzel, Georgia, serif"
              >
                Olympus Hub
              </text>
            </g>

            {/* Chapter Bronze Medallion Pins */}
            {visibleChapters.map((c) => {
              const u = isUnlocked(c);
              const d = isCompleted(c);
              const active = c.id === selected.id;
              return (
                <g
                  key={c.id}
                  className="cursor-pointer"
                  onClick={() => onSelect(c.id)}
                  role="button"
                  aria-label={`${c.title} (${d ? 'Cleared' : u ? 'Ready' : 'Locked'})`}
                >
                  {active && (
                    <circle cx={c.mapX} cy={c.mapY} r="24" fill="none" stroke="#9c3f26" strokeWidth="4" />
                  )}
                  <circle
                    cx={c.mapX}
                    cy={c.mapY}
                    r="16"
                    fill={d ? '#15803d' : u ? '#e5b23c' : '#574636'}
                    stroke="#241a12"
                    strokeWidth="3"
                  />
                  <text
                    x={c.mapX}
                    y={c.mapY + 5}
                    textAnchor="middle"
                    fill={d ? '#fbf6ec' : u ? '#241a12' : '#d4c1a0'}
                    fontSize="12"
                    fontWeight="800"
                  >
                    {d ? '✓' : u ? c.order : '•'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Carved Marble Briefing Plaque */}
        <aside className="lg:col-span-4 flex flex-col justify-between rounded-2xl marble-panel p-6">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#725a45] font-semibold">
              <span>{selected.actLabel}</span>
              <span className="inline-flex items-center gap-1 text-[#9c3f26]">
                {completed ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803d]" /> Cleared
                  </>
                ) : unlocked ? (
                  <>
                    <Swords className="w-3.5 h-3.5" /> Ready
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-[#725a45]" /> Locked
                  </>
                )}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-4">
              {(() => {
                const heroArt = getCharacterArt(selected.hero);
                return heroArt ? (
                  <div className="w-[88px] h-[88px] rounded-xl overflow-hidden border-2 border-[#6b4310] bg-[#164268] shadow-md shrink-0">
                    <img
                      src={heroArt.url}
                      alt={selected.heroName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      style={{ objectPosition: heroArt.objectPosition }}
                    />
                  </div>
                ) : (
                  <VectorPortrait
                    sprite={selected.hero}
                    size={88}
                    bg="#164268"
                    accentRings
                    className="border-2 border-[#6b4310]"
                  />
                );
              })()}
              <div>
                <h2 className="font-display text-2xl font-bold text-[#241a12] leading-tight">
                  {selected.title}
                </h2>
                <p className="text-sm font-semibold text-[#7a2d19] mt-0.5">{selected.location}</p>
                <p className="text-xs font-semibold text-[#164268] mt-1">Play as {selected.heroName}</p>
              </div>
            </div>

            <p className="mt-5 text-sm text-[#3c2d20] leading-relaxed">{selected.subtitle}.</p>
            <p className="mt-2 text-xs text-[#5c4836] leading-relaxed">{selected.eraTip}</p>

            {selected.curseLabel && (
              <p className="mt-3 text-xs font-bold text-[#9c3f26]">{selected.curseLabel}</p>
            )}

            <div className="mt-5 pt-4 border-t border-[#b59461]/50 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#725a45]">Signature Power</span>
                <span className="text-[#241a12] font-bold">{selected.signatureAbility.label}</span>
              </div>
              {selected.boss && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#725a45]">Main Foe</span>
                  <span className="text-[#9c3f26] font-bold">{selected.boss.name}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#725a45]">Reward</span>
                <span className="text-[#8a5d0e] font-bold tabular-nums">
                  {completed ? Math.round(selected.reward.ambrosia * 0.4) : selected.reward.ambrosia} Ambrosia
                </span>
              </div>
              {selected.storyObjective && (
                <div className="pt-2 border-t border-[#b59461]/35">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#725a45] font-semibold">Story Objective</span>
                    <span className="text-[#8a5d0e] font-bold tabular-nums">
                      +{selected.storyObjective.rewardAmbrosia}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#241a12] mt-0.5">{selected.storyObjective.title}</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6">
            <button
              type="button"
              disabled={!unlocked}
              onClick={() => onStartChapter(selected)}
              className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-bold ${
                unlocked ? 'bronze-btn cursor-pointer' : 'bg-[#d4c1a0] text-[#725a45] border-2 border-[#a8957a] cursor-not-allowed'
              }`}
            >
              {unlocked ? <Play className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {selected.objective === 'cutscene'
                ? 'Watch Scene'
                : completed
                  ? 'Replay Battle'
                  : unlocked
                    ? 'Enter Battle'
                    : 'Clear Previous Chapter'}
            </button>
          </div>
        </aside>
      </div>

      {/* Scrollable Bronze Chapter Strip */}
      <div className="mt-6 flex items-center gap-2.5 overflow-x-auto pb-2">
        {visibleChapters.map((c) => {
          const u = isUnlocked(c);
          const d = isCompleted(c);
          const active = c.id === selected.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelect(c.id)}
              className={`px-3.5 py-2 rounded-lg border-2 text-left transition shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#241a12] border-[#e5b23c] text-[#fef3c7]'
                  : 'bg-[#faf4e7] border-[#b59461] text-[#241a12] hover:bg-[#efe2ca]'
              }`}
            >
              <div className={`flex items-center gap-1.5 text-[11px] font-semibold tabular-nums ${active ? 'text-[#e5b23c]' : 'text-[#725a45]'}`}>
                <span>{c.order}.</span>
                <span>{d ? 'Cleared' : u ? c.heroName : 'Locked'}</span>
                {c.reward.relics && <Sparkles className="w-3 h-3" />}
              </div>
              <div className="text-xs font-bold whitespace-nowrap mt-0.5">{c.title}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
