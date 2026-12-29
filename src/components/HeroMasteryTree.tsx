import { useState } from 'react';
import {
  Award,
  Check,
  Feather,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  Lock,
  RotateCcw,
  Shield,
  Sparkles,
  Sword,
  Target,
  Zap,
} from 'lucide-react';
import {
  BRANCH_METADATA,
  MASTERY_PERKS,
  type MasteryBranchId,
  type MasteryPerk,
} from '../game/data/mastery';
import { PANTHEON_DEITIES } from '../game/data/pantheon';
import type { ProgressState } from '../game/types';
import { sound } from '../game/audio';

interface HeroMasteryTreeProps {
  progress: ProgressState;
  onUnlockMastery: (perk: MasteryPerk) => void;
  onRefundMastery: () => void;
  onOpenPantheon?: () => void;
}

export function HeroMasteryTree({
  progress,
  onUnlockMastery,
  onRefundMastery,
  onOpenPantheon,
}: HeroMasteryTreeProps) {
  const [selectedBranch, setSelectedBranch] = useState<'all' | MasteryBranchId>('all');
  const [confirmRefund, setConfirmRefund] = useState(false);
  const [expandedLoreIds, setExpandedLoreIds] = useState<string[]>([]);

  const toggleLore = (id: string) => {
    setExpandedLoreIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const unlockedSet = new Set(progress.unlockedMasteryPerks ?? []);

  const totalSpentAmbrosia = MASTERY_PERKS.reduce(
    (sum, p) => (unlockedSet.has(p.id) ? sum + p.ambrosiaCost : sum),
    0
  );

  const totalDevotion = PANTHEON_DEITIES.reduce(
    (sum, d) => sum + (progress.pantheonDevotion?.[d.id] ?? 0),
    0
  );

  const getPerkIcon = (iconName: MasteryPerk['iconName'], className = 'w-5 h-5') => {
    switch (iconName) {
      case 'sword':
        return <Sword className={className} />;
      case 'target':
        return <Target className={className} />;
      case 'zap':
        return <Zap className={className} />;
      case 'heart':
        return <Heart className={className} />;
      case 'shield':
        return <Shield className={className} />;
      case 'flame':
        return <Flame className={className} />;
      case 'feather':
        return <Feather className={className} />;
      case 'sparkles':
        return <Sparkles className={className} />;
      case 'infinity':
        return <InfinityIcon className={className} />;
      default:
        return <Award className={className} />;
    }
  };

  const branches: MasteryBranchId[] =
    selectedBranch === 'all' ? ['might', 'vitality', 'transcendence'] : [selectedBranch];

  const handleUnlock = (perk: MasteryPerk) => {
    sound.playShieldReflect();
    onUnlockMastery(perk);
  };

  const handleRefund = () => {
    sound.playShieldReflect();
    onRefundMastery();
    setConfirmRefund(false);
  };

  return (
    <div className="space-y-6">
      {/* Overview & Currency Bar */}
      <div className="rounded-2xl marble-panel p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#725a45]">
              <span>Olympian Sanction</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#9c3f26]">Permanent Passive Perks</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {unlockedSet.size} / {MASTERY_PERKS.length} Awakened
              </span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#241a12] mt-0.5">
              Hero Mastery Trees
            </h2>
            <p className="text-xs sm:text-sm text-[#4a3728] mt-1 max-w-2xl leading-relaxed">
              Spend unlocked Ambrosia and Pantheon Devotion earned across campaign chapters to temper
              every playable hero with passive lifesteal, critical strike multipliers, and hazard resistances.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Currency Badges */}
            <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#e7dac2]/80 border border-[#b59461]/60">
              <div>
                <div className="text-[11px] font-semibold text-[#725a45]">
                  Ambrosia
                </div>
                <div className="font-display text-base font-bold text-[#9c3f26] tabular-nums">
                  {progress.ambrosia}
                </div>
              </div>
              <div className="w-px h-7 bg-[#b59461]/40" />
              <div>
                <div className="text-[11px] font-semibold text-[#725a45]">
                  Total Devotion
                </div>
                <div className="font-display text-base font-bold text-[#164268] tabular-nums">
                  {totalDevotion} pts
                </div>
              </div>
            </div>

            {/* Respec Button */}
            {unlockedSet.size > 0 && (
              <div>
                {!confirmRefund ? (
                  <button
                    type="button"
                    onClick={() => setConfirmRefund(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#e7dac2] hover:bg-[#d8c5a4] text-xs font-bold text-[#4a3728] border border-[#b59461] transition cursor-pointer"
                    title="Refund all masteries and reclaim spent Ambrosia and Devotion"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Refund All
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleRefund}
                      className="px-3 py-1.5 rounded-lg bg-[#9c3f26] text-[#fbf6ec] text-xs font-bold cursor-pointer hover:brightness-110"
                    >
                      Confirm ({totalSpentAmbrosia} Ambr)
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRefund(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#e7dac2] text-[#4a3728] text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Pantheon Devotion Quick Ticker */}
        <div className="mt-4 pt-3.5 border-t border-[#b59461]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-[#4a3728]">
            <span className="font-bold text-[#241a12]">Pantheon Standing:</span>
            {PANTHEON_DEITIES.map((d) => {
              const pts = progress.pantheonDevotion?.[d.id] ?? 0;
              const isPatron = progress.patronDeity === d.id;
              return (
                <span key={d.id} className="tabular-nums flex items-center gap-1">
                  <span className="font-semibold">{d.name}:</span>
                  <span className="font-bold text-[#164268]">{pts}</span>
                  {isPatron && (
                    <span className="text-[10px] text-[#9c3f26] font-bold">(Patron)</span>
                  )}
                </span>
              );
            })}
          </div>
          {onOpenPantheon && (
            <button
              type="button"
              onClick={onOpenPantheon}
              className="text-xs font-bold text-[#164268] hover:text-[#9c3f26] underline underline-offset-2 transition cursor-pointer"
            >
              Increase Devotion in Pantheon &rarr;
            </button>
          )}
        </div>
      </div>

      {/* Branch Filter Segmented Control */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#e7dac2] border-2 border-[#b59461] w-full sm:w-fit overflow-x-auto">
        {(
          [
            { id: 'all', label: 'All Branches' },
            { id: 'might', label: 'Titanslayer Might' },
            { id: 'vitality', label: 'Nemean Vitality' },
            { id: 'transcendence', label: 'Stygian Transcendence' },
          ] as const
        ).map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setSelectedBranch(b.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedBranch === b.id
                ? 'bg-[#164268] text-[#fbf6ec]'
                : 'text-[#4a3728] hover:text-[#241a12]'
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {/* Mastery Trees Grid */}
      <div
        className={`grid gap-6 items-start ${
          selectedBranch === 'all'
            ? 'grid-cols-1 lg:grid-cols-3'
            : 'grid-cols-1 max-w-xl mx-auto'
        }`}
      >
        {branches.map((branchId) => {
          const meta = BRANCH_METADATA[branchId];
          const branchPerks = MASTERY_PERKS.filter((p) => p.branch === branchId).sort(
            (a, b) => a.tier - b.tier
          );
          const unlockedInBranch = branchPerks.filter((p) => unlockedSet.has(p.id)).length;

          return (
            <div
              key={branchId}
              className="rounded-2xl marble-panel p-5 border-2 border-[#b59461]/70 flex flex-col h-full"
            >
              {/* Branch Header */}
              <div className="pb-4 border-b border-[#b59461]/50">
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span style={{ color: meta.themeColor }}>
                    {meta.deityName}
                  </span>
                  <span className="text-[#725a45] tabular-nums">
                    {unlockedInBranch} / {branchPerks.length} unlocked
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#241a12] mt-2">
                  {meta.title}
                </h3>
                <p className="text-xs font-medium text-[#725a45] mt-0.5">{meta.subtitle}</p>
                <p className="text-xs text-[#4a3728] mt-2 italic leading-relaxed">
                  {meta.philosophy}
                </p>
              </div>

              {/* Perks Tiered Chain */}
              <div className="mt-5 space-y-4 flex-1 flex flex-col justify-between">
                {branchPerks.map((perk, index) => {
                  const isUnlocked = unlockedSet.has(perk.id);
                  const meetsPrereq =
                    !perk.requiresPerkId || unlockedSet.has(perk.requiresPerkId);

                  // Devotion check
                  const affinityPts = progress.pantheonDevotion?.[perk.deityAffinity] ?? 0;
                  const patronPts = progress.pantheonDevotion?.[progress.patronDeity] ?? 0;
                  const availableDevotion = Math.max(affinityPts, patronPts);
                  const hasDevotion = availableDevotion >= perk.devotionCost;
                  const hasAmbrosia = progress.ambrosia >= perk.ambrosiaCost;
                  const canUnlock = !isUnlocked && meetsPrereq && hasAmbrosia && hasDevotion;

                  const prereqPerk = perk.requiresPerkId
                    ? MASTERY_PERKS.find((p) => p.id === perk.requiresPerkId)
                    : null;

                  return (
                    <div key={perk.id} className="relative">
                      {/* Connection Line to Next Tier */}
                      {index < branchPerks.length - 1 && (
                        <div
                          className={`absolute left-6 -bottom-4 w-0.5 h-4 z-0 transition-colors ${
                            isUnlocked ? 'bg-[#c99224]' : 'bg-[#b59461]/40'
                          }`}
                        />
                      )}

                      {/* Perk Card */}
                      <div
                        className={`relative z-10 rounded-xl p-4 transition-all ${
                          isUnlocked
                            ? 'bg-[#fcf8f0] border-2 border-[#c99224] shadow-sm'
                            : meetsPrereq
                              ? 'bg-[#f8f2e4] border border-[#b59461]/80 hover:border-[#9c3f26]'
                              : 'bg-[#ebdcc4]/60 border border-[#b59461]/40 opacity-70'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {/* Icon Container */}
                          <div
                            className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                              isUnlocked
                                ? 'bg-[#9c3f26] text-[#fbf6ec] border-[#6b4310]'
                                : meetsPrereq
                                  ? 'bg-[#e7dac2] text-[#4a3728] border-[#b59461]'
                                  : 'bg-[#d8c5a4] text-[#8c745d] border-[#b59461]/50'
                            }`}
                          >
                            {isUnlocked ? (
                              <Check className="w-5 h-5 text-[#fbf6ec]" />
                            ) : !meetsPrereq ? (
                              <Lock className="w-5 h-5 text-[#8c745d]" />
                            ) : (
                              getPerkIcon(perk.iconName)
                            )}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#725a45]">
                                Tier {perk.tier} · {perk.deityAffinity.charAt(0).toUpperCase() + perk.deityAffinity.slice(1)}
                              </span>
                              {isUnlocked && (
                                <span className="text-[11px] font-bold text-[#15803d] flex items-center gap-1 whitespace-nowrap shrink-0">
                                  <Check className="w-3.5 h-3.5" /> Unlocked
                                </span>
                              )}
                            </div>

                            <h4 className="font-display text-base font-bold text-[#241a12] truncate mt-0.5">
                              {perk.name}
                            </h4>

                            <div className="text-xs font-bold text-[#9c3f26] mt-1 leading-snug">
                              {perk.effectLabel}
                            </div>

                            <p className="text-xs text-[#4a3728] mt-1 leading-relaxed">
                              {perk.description}
                            </p>

                            <button
                              type="button"
                              onClick={() => toggleLore(perk.id)}
                              className="mt-1.5 text-[11px] font-semibold text-[#725a45] hover:text-[#241a12] underline underline-offset-2 cursor-pointer"
                            >
                              {expandedLoreIds.includes(perk.id) ? 'Hide lore' : 'Read lore'}
                            </button>
                            {expandedLoreIds.includes(perk.id) && (
                              <p className="text-[11px] text-[#725a45] mt-1 italic leading-relaxed">
                                &ldquo;{perk.loreSnippet}&rdquo;
                              </p>
                            )}

                            {/* Unlock Action or Lock Notice */}
                            <div className="mt-3 pt-3 border-t border-[#b59461]/40">
                              {isUnlocked ? (
                                <div className="text-[11px] font-semibold text-[#15803d]">
                                  Active in all chapters and hero battles
                                </div>
                              ) : meetsPrereq ? (
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between text-[11px] font-bold text-[#4a3728] tabular-nums">
                                    <span>
                                      Cost: {perk.ambrosiaCost} Ambrosia · {perk.devotionCost} Devotion
                                    </span>
                                    <span
                                      className={
                                        hasAmbrosia && hasDevotion
                                          ? 'text-[#15803d]'
                                          : 'text-[#9c3f26]'
                                      }
                                    >
                                      {hasAmbrosia && hasDevotion ? 'Ready' : 'Requirements needed'}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={!canUnlock}
                                    onClick={() => handleUnlock(perk)}
                                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                                      canUnlock
                                        ? 'bronze-btn shadow cursor-pointer'
                                        : 'bg-[#d4c1a0] text-[#725a45] border border-[#a8957a] cursor-not-allowed opacity-80'
                                    }`}
                                  >
                                    {!hasAmbrosia
                                      ? `Need ${perk.ambrosiaCost - progress.ambrosia} more Ambrosia`
                                      : !hasDevotion
                                        ? `Need ${perk.devotionCost - availableDevotion} more Devotion`
                                        : `Unlock · ${perk.ambrosiaCost} Ambr · ${perk.devotionCost} Devotion`}
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#725a45]">
                                  <Lock className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    Requires Tier {perk.tier - 1}: {prereqPerk?.name ?? 'Previous perk'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
