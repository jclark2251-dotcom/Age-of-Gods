import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import {
  ArrowLeftRight,
  ArrowUpCircle,
  Award,
  BookmarkCheck,
  Check,
  ChevronRight,
  Coins,
  Compass,
  Droplets,
  Flame,
  Lock,
  Pencil,
  Save,
  Scale,
  Shield,
  Swords,
  Wind,
  X,
} from 'lucide-react';
import { CHAPTERS } from '../game/data/chapters';
import {
  BOSS_LOADOUT_RECOMMENDATIONS,
  DEFAULT_RELIC_LOADOUTS,
  formatRomanRank,
  getMinorRelicDef,
  getMinorRelicRank,
  getMinorRelicUpgradeCost,
  MAX_EQUIPPED_MINOR_RELICS,
  MAX_MINOR_RELIC_RANK,
  MINOR_RELICS,
  summarizeEquippedMinorRelics,
  type MinorRelicCategory,
  type MinorRelicDef,
} from '../game/data/minorRelics';
import type { MinorRelicId, ProgressState } from '../game/types';

interface RelicVaultProps {
  progress: ProgressState;
  onUnlockMinorRelic: (relic: MinorRelicDef) => void;
  onUpgradeMinorRelic: (id: MinorRelicId) => void;
  onToggleEquipMinorRelic: (id: MinorRelicId) => void;
  onReplaceMinorRelicSlot: (slotIndex: number, id: MinorRelicId) => void;
  onApplyRelicLoadout: (relicIds: MinorRelicId[]) => void;
  onSaveRelicLoadout: (slotId: string, name: string, relicIds: MinorRelicId[]) => void;
  onJumpToChapter: (chapterId: string) => void;
}

const RELIC_ICONS: Record<MinorRelicId, typeof Award> = {
  laurel_charm: Award,
  olive_vial: Droplets,
  hermes_anklet: Wind,
  bronze_buckler: Shield,
  delphi_compass: Compass,
  styx_coin: Coins,
  forge_cinder: Flame,
  nemesis_scale: Scale,
};

const CATEGORY_LABELS: Record<MinorRelicCategory, string> = {
  offense: 'Offense',
  defense: 'Defense',
  mobility: 'Mobility',
  utility: 'Utility',
};

function arraysMatch(a: MinorRelicId[], b: MinorRelicId[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((id) => setA.has(id));
}

function getChapterLabel(chapterId: string): { title: string; bossName: string; cleared: boolean } | null {
  const ch = CHAPTERS.find((c) => c.id === chapterId);
  if (!ch) return null;
  return {
    title: ch.title,
    bossName: ch.boss?.name ?? ch.title,
    cleared: false,
  };
}

interface ArtifactTiltCardProps {
  variant: 'default' | 'equipped' | 'mastered' | 'locked';
  maxTilt?: number;
  className: string;
  onClick?: () => void;
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void;
  children: ReactNode;
}

function canUseDesktopTilt(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function ArtifactTiltCard({
  variant,
  maxTilt = 5.5,
  className,
  onClick,
  onKeyDown,
  children,
}: ArtifactTiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const resetTilt = () => {
    const el = cardRef.current;
    if (!el) return;
    el.dataset.tilting = 'false';
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
    el.style.setProperty('--shimmer-o', '0');
    el.style.setProperty('--sweep-pos', '-120%');
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !canUseDesktopTilt()) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const rotateY = (px - 0.5) * 2 * maxTilt;
    const rotateX = (0.5 - py) * 2 * maxTilt;

    el.dataset.tilting = 'true';
    el.style.setProperty('--tilt-x', `${rotateX.toFixed(2)}deg`);
    el.style.setProperty('--tilt-y', `${rotateY.toFixed(2)}deg`);
    el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--shimmer-o', '1');
    el.style.setProperty('--sweep-pos', `${(px * 140 - 20).toFixed(1)}%`);
  };

  return (
    <div
      ref={cardRef}
      data-variant={variant}
      data-tilting="false"
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
      className={`artifact-tilt-card ${className}`}
    >
      <div className="artifact-tilt-content flex flex-col justify-between h-full w-full">
        {children}
      </div>
    </div>
  );
}

export function RelicVault({
  progress,
  onUnlockMinorRelic,
  onUpgradeMinorRelic,
  onToggleEquipMinorRelic,
  onReplaceMinorRelicSlot,
  onApplyRelicLoadout,
  onSaveRelicLoadout,
  onJumpToChapter,
}: RelicVaultProps) {
  const unlocked = progress.unlockedMinorRelics ?? [];
  const equipped = progress.equippedMinorRelics ?? [];
  const savedLoadouts = progress.relicLoadouts ?? DEFAULT_RELIC_LOADOUTS;
  const slotsFull = equipped.length >= MAX_EQUIPPED_MINOR_RELICS;

  const [categoryFilter, setCategoryFilter] = useState<'all' | MinorRelicCategory>('all');
  const [ownershipFilter, setOwnershipFilter] = useState<'all' | 'owned'>('all');
  const [selectedId, setSelectedId] = useState<MinorRelicId>(
    equipped[0] ?? unlocked[0] ?? MINOR_RELICS[0].id
  );
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const equippedDefs = equipped
    .map((id) => getMinorRelicDef(id))
    .filter((r): r is MinorRelicDef => Boolean(r));

  const combinedBuffs = useMemo(
    () => summarizeEquippedMinorRelics(equipped, progress),
    [equipped, progress]
  );

  const filteredRelics = useMemo(() => {
    return MINOR_RELICS.filter((r) => {
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (ownershipFilter === 'owned' && !unlocked.includes(r.id)) return false;
      return true;
    });
  }, [categoryFilter, ownershipFilter, unlocked]);

  const selectedRelic = getMinorRelicDef(selectedId) ?? MINOR_RELICS[0];
  const selectedUnlocked = unlocked.includes(selectedRelic.id);
  const selectedEquipped = equipped.includes(selectedRelic.id);
  const selectedRank = getMinorRelicRank(progress, selectedRelic.id);
  const selectedUpgradeCost = selectedUnlocked
    ? getMinorRelicUpgradeCost(selectedRelic, selectedRank)
    : null;
  const canAffordUnlock = progress.ambrosia >= selectedRelic.ambrosiaCost;
  const canAffordUpgrade = selectedUpgradeCost !== null && progress.ambrosia >= selectedUpgradeCost;
  const SelectedIcon = RELIC_ICONS[selectedRelic.id];

  const handleSavePreset = (slotId: string, name: string) => {
    onSaveRelicLoadout(slotId, name, equipped);
    setSavedNoticeId(slotId);
    window.setTimeout(() => {
      setSavedNoticeId((prev) => (prev === slotId ? null : prev));
    }, 1600);
  };

  const startRename = (slotId: string, currentName: string) => {
    setEditingSlotId(slotId);
    setDraftName(currentName);
  };

  const commitRename = (slotId: string, currentIds: MinorRelicId[]) => {
    onSaveRelicLoadout(slotId, draftName, currentIds);
    setEditingSlotId(null);
    setDraftName('');
  };

  return (
    <div className="space-y-7">
      {/* Section 1: Active 2-Slot Loadout + Saved Presets */}
      <section className="rounded-2xl marble-panel p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#b59461]/45">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#241a12]">Relic Vault</h2>
            <p className="text-xs sm:text-sm text-[#4a3728] mt-0.5">
              Inspect, upgrade to Rank III, and swap saved relic loadouts before difficult boss chapters.
            </p>
          </div>
          <div className="text-xs font-semibold text-[#725a45] tabular-nums shrink-0">
            <span className="font-bold text-[#164268]">
              {equipped.length} / {MAX_EQUIPPED_MINOR_RELICS} equipped
            </span>
            <span aria-hidden="true"> · </span>
            <span>
              {unlocked.length} / {MINOR_RELICS.length} owned
            </span>
            <span aria-hidden="true"> · </span>
            <span className="font-bold text-[#9c3f26]">{progress.ambrosia} Ambrosia</span>
          </div>
        </div>

        {/* Two Carved Equipment Slots */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {[0, 1].map((slotIdx) => {
            const def = equippedDefs[slotIdx];
            if (!def) {
              return (
                <div
                  key={slotIdx}
                  className="rounded-xl border-2 border-dashed border-[#b59461] bg-[#e7dac2]/45 px-4 py-4 flex items-center gap-3.5 min-h-[88px]"
                >
                  <div className="w-11 h-11 rounded-lg bg-[#d4c1a0]/65 border border-[#b59461]/60 flex items-center justify-center text-[#725a45] shrink-0">
                    <Shield className="w-5 h-5 opacity-55" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#725a45]">
                      Slot {slotIdx === 0 ? 'I' : 'II'}
                    </div>
                    <div className="text-sm font-semibold text-[#5c4836]">
                      Empty — equip any owned relic below
                    </div>
                  </div>
                </div>
              );
            }
            const Icon = RELIC_ICONS[def.id];
            const rank = getMinorRelicRank(progress, def.id);
            const activeLabel = def.rankLabels[rank - 1];
            const isSelected = selectedId === def.id;

            return (
              <ArtifactTiltCard
                key={def.id}
                variant="equipped"
                maxTilt={4.5}
                onClick={() => setSelectedId(def.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(def.id);
                  }
                }}
                className={`rounded-xl border-2 bg-[#164268] text-[#fbf6ec] px-4 py-3.5 shadow-md min-h-[88px] cursor-pointer ${
                  isSelected ? 'border-[#fde68a]' : 'border-[#e5b23c]/75 hover:border-[#fde68a]'
                }`}
              >
                <div className="flex items-center justify-between gap-3 w-full my-auto">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 border border-[#e5b23c]/70 bg-[#0f2d47] text-[#fde68a]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#bae6fd] truncate">
                        Slot {slotIdx === 0 ? 'I' : 'II'} · Rank {formatRomanRank(rank)} · {def.origin}
                      </div>
                      <div className="font-display text-base font-bold truncate">{def.name}</div>
                      <div className="text-xs font-bold text-[#fde68a] truncate">{activeLabel}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleEquipMinorRelic(def.id);
                    }}
                    aria-label={`Unequip ${def.name}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0f2d47] hover:bg-[#9c3f26] text-[11px] font-bold text-[#fbf6ec] border border-[#e5b23c]/40 transition-colors shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </ArtifactTiltCard>
            );
          })}
        </div>

        {/* Active Combined Totals */}
        <div className="mt-4 pt-3.5 border-t border-[#b59461]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <p className="text-[#4a3728] font-medium">
            <span className="font-bold text-[#241a12]">Combined Totals:</span>{' '}
            {combinedBuffs.length > 0 ? (
              <span className="font-bold text-[#164268]">{combinedBuffs.join(' · ')}</span>
            ) : (
              <span className="text-[#725a45]">No passive bonuses active yet</span>
            )}
          </p>
        </div>

        {/* Saved Custom Loadouts Switcher */}
        <div className="mt-4 pt-4 border-t border-[#b59461]/35">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h3 className="text-xs font-bold text-[#241a12] flex items-center gap-1.5">
              <BookmarkCheck className="w-3.5 h-3.5 text-[#9c3f26]" />
              Saved Loadouts
            </h3>
            <span className="text-[11px] font-medium text-[#725a45]">
              Swap in one click before entering a battle
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {savedLoadouts.map((preset) => {
              const validIds = preset.relicIds.filter((id) => unlocked.includes(id));
              const isCurrent = validIds.length > 0 && arraysMatch(equipped, validIds);
              const isEditing = editingSlotId === preset.id;
              const justSaved = savedNoticeId === preset.id;
              const names = validIds
                .map((id) => getMinorRelicDef(id)?.name)
                .filter((n): n is string => Boolean(n));

              return (
                <div
                  key={preset.id}
                  className={`py-2.5 border-b md:border-b-0 md:border-r last:border-0 border-[#b59461]/35 md:pr-3 flex flex-col justify-between gap-2`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      {isEditing ? (
                        <form
                          className="flex items-center gap-1.5 w-full"
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitRename(preset.id, validIds);
                          }}
                        >
                          <input
                            type="text"
                            maxLength={24}
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            autoFocus
                            aria-label="Loadout name"
                            className="flex-1 min-w-0 px-2 py-1 rounded-md bg-[#faf4e7] border border-[#b59461] text-xs font-bold text-[#241a12] focus:outline-none focus:border-[#164268]"
                          />
                          <button
                            type="submit"
                            className="px-2 py-1 rounded-md bg-[#164268] text-[#fbf6ec] text-[11px] font-bold cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSlotId(null)}
                            className="p-1 text-[#725a45] hover:text-[#241a12] cursor-pointer"
                            aria-label="Cancel rename"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <span className="font-display text-sm font-bold text-[#241a12] truncate">
                            {preset.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => startRename(preset.id, preset.name)}
                            aria-label={`Rename ${preset.name}`}
                            className="text-[#725a45] hover:text-[#164268] p-1 rounded cursor-pointer shrink-0"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-[#5c4836] truncate mt-0.5">
                      {names.length > 0 ? names.join(' · ') : 'Empty preset'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={validIds.length === 0 || isCurrent}
                      onClick={() => onApplyRelicLoadout(validIds)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                        isCurrent
                          ? 'bg-[#15803d]/15 text-[#15803d] border border-[#15803d]/35 cursor-default'
                          : validIds.length === 0
                            ? 'bg-[#e7dac2]/70 text-[#8c745d] border border-[#b59461]/40 cursor-not-allowed'
                            : 'bg-[#164268] hover:bg-[#1f5584] text-[#fbf6ec] cursor-pointer'
                      }`}
                    >
                      {isCurrent ? 'Active' : 'Equip'}
                    </button>
                    <button
                      type="button"
                      disabled={equipped.length === 0}
                      onClick={() => handleSavePreset(preset.id, preset.name)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#e7dac2] hover:bg-[#d8c4a0] disabled:opacity-50 text-[11px] font-bold text-[#241a12] border border-[#b59461]/70 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                    >
                      {justSaved ? (
                        <>
                          <Check className="w-3 h-3 text-[#15803d]" /> Saved
                        </>
                      ) : (
                        <>
                          <Save className="w-3 h-3" /> Save Current
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2: Filterable Catalog + Live Relic Inspector */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-[#e7dac2] border border-[#b59461] overflow-x-auto w-full sm:w-fit"
            role="tablist"
            aria-label="Relic category filter"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'offense', label: 'Offense' },
                { id: 'defense', label: 'Defense' },
                { id: 'mobility', label: 'Mobility' },
                { id: 'utility', label: 'Utility' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={categoryFilter === f.id}
                onClick={() => setCategoryFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  categoryFilter === f.id
                    ? 'bg-[#9c3f26] text-[#fbf6ec] shadow-sm'
                    : 'text-[#4a3728] hover:text-[#241a12]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#e7dac2] border border-[#b59461] w-fit">
            {(
              [
                { id: 'all', label: 'Show All' },
                { id: 'owned', label: `Owned (${unlocked.length})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOwnershipFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  ownershipFilter === f.id
                    ? 'bg-[#164268] text-[#fbf6ec]'
                    : 'text-[#4a3728] hover:text-[#241a12]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_370px] gap-5 items-start">
          {/* Left: Relic Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredRelics.length === 0 ? (
              <div className="sm:col-span-2 rounded-2xl marble-panel p-6 text-center text-sm text-[#4a3728]">
                No owned relics match this category yet. Switch to Show All to unlock more.
              </div>
            ) : (
              filteredRelics.map((relic) => {
                const Icon = RELIC_ICONS[relic.id];
                const isUnlocked = unlocked.includes(relic.id);
                const isEquipped = equipped.includes(relic.id);
                const isSelected = selectedId === relic.id;
                const rank = getMinorRelicRank(progress, relic.id);
                const canAfford = progress.ambrosia >= relic.ambrosiaCost;
                const upgradeCost = isUnlocked ? getMinorRelicUpgradeCost(relic, rank) : null;
                const canUpgrade = upgradeCost !== null && progress.ambrosia >= upgradeCost;

                const tiltVariant = !isUnlocked
                  ? 'locked'
                  : rank >= MAX_MINOR_RELIC_RANK
                    ? 'mastered'
                    : isEquipped
                      ? 'equipped'
                      : 'default';

                return (
                  <ArtifactTiltCard
                    key={relic.id}
                    variant={tiltVariant}
                    maxTilt={5.5}
                    onClick={() => setSelectedId(relic.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(relic.id);
                      }
                    }}
                    className={`rounded-2xl p-4 cursor-pointer ${
                      isSelected
                        ? 'marble-panel border-2 border-[#164268] shadow-md'
                        : isEquipped
                          ? 'marble-panel border-2 border-[#e5b23c]'
                          : isUnlocked
                            ? 'marble-panel hover:border-[#c99224]'
                            : 'bg-[#e7dac2]/65 border border-[#b59461]/60 hover:bg-[#e7dac2]/85'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className="w-10 h-10 rounded-lg flex items-center justify-center border border-[#b59461]/70 bg-[#efe3ce] shrink-0"
                          style={{ color: isUnlocked ? relic.accent : '#725a45' }}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <div className="text-right text-[11px] font-bold shrink-0">
                          {isEquipped ? (
                            <span className="inline-flex items-center gap-0.5 text-[#164268]">
                              <Check className="w-3.5 h-3.5" /> Equipped
                            </span>
                          ) : isUnlocked ? (
                            <span className="text-[#15803d]">
                              Rank {formatRomanRank(rank)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 tabular-nums text-[#725a45]">
                              <Lock className="w-3 h-3" /> {relic.ambrosiaCost}
                            </span>
                          )}
                          {canUpgrade && (
                            <div className="text-[10px] font-bold text-[#9c3f26] mt-0.5">
                              Upgrade ready
                            </div>
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] font-semibold text-[#725a45] mt-3">
                        {CATEGORY_LABELS[relic.category]} · {relic.origin}
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#241a12] leading-snug">
                        {relic.name}
                      </h3>
                      <p className="text-xs font-bold mt-1" style={{ color: relic.accent }}>
                        {relic.rankLabels[rank - 1]}
                      </p>
                      <p className="text-xs text-[#4a3728] mt-1.5 leading-relaxed">
                        {relic.description}
                      </p>

                      {isUnlocked && (
                        <div className="mt-3 flex items-center gap-1" aria-label={`Rank ${rank} of ${MAX_MINOR_RELIC_RANK}`}>
                          {[1, 2, 3].map((step) => (
                            <span
                              key={step}
                              className={`h-1.5 flex-1 rounded-sm border border-[#6b4310]/35 ${
                                step <= rank ? 'bg-[#c99224]' : 'bg-[#d4c1a0]'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <div
                      className="mt-4 flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isUnlocked ? (
                        isEquipped ? (
                          <button
                            type="button"
                            onClick={() => onToggleEquipMinorRelic(relic.id)}
                            className="flex-1 py-2 rounded-lg text-xs font-bold bg-[#e7dac2] hover:bg-[#9c3f26] text-[#241a12] hover:text-[#fbf6ec] border border-[#b59461] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Unequip
                          </button>
                        ) : slotsFull ? (
                          <button
                            type="button"
                            onClick={() => setSelectedId(relic.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold bg-[#164268] hover:bg-[#1f5584] text-[#fbf6ec] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" /> Inspect & Swap
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleEquipMinorRelic(relic.id)}
                            className="flex-1 py-2 rounded-lg text-xs font-bold bronze-btn whitespace-nowrap cursor-pointer"
                          >
                            Equip
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            setSelectedId(relic.id);
                            onUnlockMinorRelic(relic);
                          }}
                          className={`flex-1 py-2 rounded-lg text-xs font-bold tabular-nums whitespace-nowrap ${
                            canAfford
                              ? 'bronze-btn cursor-pointer'
                              : 'bg-[#d4c1a0] text-[#725a45] border border-[#a8957a] cursor-not-allowed'
                          }`}
                        >
                          Unlock · {relic.ambrosiaCost} Ambrosia
                        </button>
                      )}
                    </div>
                  </ArtifactTiltCard>
                );
              })
            )}
          </div>

          {/* Right: Dedicated Relic Inspector & Upgrade Panel */}
          <aside
            aria-label="Selected relic inspector"
            className="rounded-2xl marble-panel p-5 xl:sticky xl:top-20"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#b59461]/45">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-12 h-12 rounded-xl flex items-center justify-center border-2 shrink-0 ${
                    selectedUnlocked
                      ? 'artifact-emblem-shimmer border-[#c99224]'
                      : 'border-[#b59461] bg-[#efe3ce]'
                  }`}
                  style={{ color: selectedUnlocked ? selectedRelic.accent : '#725a45' }}
                >
                  <SelectedIcon className="w-6 h-6" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#725a45]">
                    {CATEGORY_LABELS[selectedRelic.category]} · {selectedRelic.origin}
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#241a12] leading-tight truncate">
                    {selectedRelic.name}
                  </h3>
                  <div
                    className={`text-xs font-bold mt-0.5 ${
                      selectedEquipped
                        ? 'text-[#164268]'
                        : selectedUnlocked
                          ? 'text-[#15803d]'
                          : 'text-[#725a45]'
                    }`}
                  >
                    {selectedEquipped
                      ? `Equipped · Rank ${formatRomanRank(selectedRank)}`
                      : selectedUnlocked
                        ? `Owned · Rank ${formatRomanRank(selectedRank)} / III`
                        : `Locked · ${selectedRelic.ambrosiaCost} Ambrosia`}
                  </div>
                </div>
              </div>
            </div>

            {/* Mythic Lore */}
            <p className="mt-4 text-xs sm:text-sm text-[#3c2d20] leading-relaxed">
              {selectedRelic.lore}
            </p>

            {/* Upgrade Tier Comparison Table */}
            <div className="mt-4 pt-4 border-t border-[#b59461]/35">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-[#241a12]">Rank Scaling</h4>
                <span className="text-[11px] font-medium text-[#725a45]">
                  {selectedUnlocked ? `Active: Rank ${formatRomanRank(selectedRank)}` : 'Starts at Rank I'}
                </span>
              </div>
              <div className="space-y-2">
                {selectedRelic.statComparison.map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="text-[11px] font-semibold text-[#5c4836]">{row.label}</div>
                    <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
                      {[0, 1, 2].map((idx) => {
                        const rankNum = idx + 1;
                        const isActiveRank = selectedUnlocked && rankNum === selectedRank;
                        const isNextRank = selectedUnlocked && rankNum === selectedRank + 1;
                        return (
                          <div
                            key={rankNum}
                            className={`py-1.5 px-2 rounded-lg text-xs font-bold transition ${
                              isActiveRank
                                ? 'bg-[#164268] text-[#fde68a]'
                                : isNextRank
                                  ? 'bg-[#e5b23c]/25 text-[#9c3f26]'
                                  : 'bg-[#e7dac2]/65 text-[#5c4836]'
                            }`}
                          >
                            <span className="block text-[10px] opacity-80">
                              Rank {formatRomanRank(rankNum)}
                            </span>
                            {row.values[idx]}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tactical Synergy */}
            <div className="mt-4 pt-4 border-t border-[#b59461]/35">
              <h4 className="text-xs font-bold text-[#241a12]">Combat Synergy</h4>
              <p className="text-xs text-[#4a3728] mt-1 leading-relaxed">
                {selectedRelic.synergyNote}
              </p>
            </div>

            {/* Ideal Boss Chapters */}
            <div className="mt-4 pt-4 border-t border-[#b59461]/35">
              <h4 className="text-xs font-bold text-[#241a12] mb-2">Recommended For</h4>
              <div className="flex flex-wrap gap-2">
                {selectedRelic.idealBossChapterIds.map((chId) => {
                  const info = getChapterLabel(chId);
                  if (!info) return null;
                  return (
                    <button
                      key={chId}
                      type="button"
                      onClick={() => onJumpToChapter(chId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#e7dac2] hover:bg-[#d8c4a0] text-[11px] font-bold text-[#241a12] border border-[#b59461]/70 transition-colors cursor-pointer"
                    >
                      <Swords className="w-3 h-3 text-[#9c3f26]" />
                      {info.bossName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inspector Actions: Unlock / Upgrade / Equip or Swap Slots */}
            <div className="mt-5 pt-4 border-t border-[#b59461]/45 space-y-2.5">
              {!selectedUnlocked ? (
                <button
                  type="button"
                  disabled={!canAffordUnlock}
                  onClick={() => onUnlockMinorRelic(selectedRelic)}
                  className={`w-full py-2.5 rounded-lg text-xs font-bold tabular-nums whitespace-nowrap ${
                    canAffordUnlock
                      ? 'bronze-btn cursor-pointer'
                      : 'bg-[#d4c1a0] text-[#725a45] border border-[#a8957a] cursor-not-allowed'
                  }`}
                >
                  Unlock · {selectedRelic.ambrosiaCost} Ambrosia
                </button>
              ) : (
                <>
                  {selectedUpgradeCost !== null ? (
                    <button
                      type="button"
                      disabled={!canAffordUpgrade}
                      onClick={() => onUpgradeMinorRelic(selectedRelic.id)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold tabular-nums whitespace-nowrap ${
                        canAffordUpgrade
                          ? 'bronze-btn cursor-pointer'
                          : 'bg-[#d4c1a0] text-[#725a45] border border-[#a8957a] cursor-not-allowed'
                      }`}
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      Upgrade to Rank {formatRomanRank(selectedRank + 1)} · {selectedUpgradeCost} Ambrosia
                    </button>
                  ) : (
                    <div className="w-full py-2.5 rounded-lg text-xs font-bold text-center bg-[#15803d]/15 text-[#15803d]">
                      Maximum Rank Reached (III)
                    </div>
                  )}

                  {selectedEquipped ? (
                    <button
                      type="button"
                      onClick={() => onToggleEquipMinorRelic(selectedRelic.id)}
                      className="w-full py-2 rounded-lg text-xs font-bold bg-[#e7dac2] hover:bg-[#9c3f26] text-[#241a12] hover:text-[#fbf6ec] border border-[#b59461] transition-colors cursor-pointer"
                    >
                      Unequip from Active Loadout
                    </button>
                  ) : slotsFull ? (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#5c4836]">
                        Replace an equipped slot:
                      </p>
                      <div className="grid grid-cols-1 gap-1.5">
                        {equippedDefs.map((slotDef, idx) => (
                          <button
                            key={slotDef.id}
                            type="button"
                            onClick={() => onReplaceMinorRelicSlot(idx, selectedRelic.id)}
                            className="w-full inline-flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#164268] hover:bg-[#1f5584] text-[#fbf6ec] text-xs font-bold transition-colors cursor-pointer"
                          >
                            <span className="truncate">
                              Swap Slot {idx === 0 ? 'I' : 'II'}: {slotDef.name}
                            </span>
                            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0 text-[#fde68a]" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleEquipMinorRelic(selectedRelic.id)}
                      className="w-full py-2.5 rounded-lg text-xs font-bold bg-[#164268] hover:bg-[#1f5584] text-[#fbf6ec] transition-colors cursor-pointer"
                    >
                      Equip in Slot {equipped.length === 0 ? 'I' : 'II'}
                    </button>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      </section>

      {/* Section 3: Specialized Boss Chapter Loadouts */}
      <section className="space-y-3.5">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#241a12]">
            Specialized Boss Loadouts
          </h2>
          <p className="text-xs sm:text-sm text-[#4a3728] mt-0.5">
            Recommended pairings tuned for the toughest encounters. Apply owned relics in one click, then jump straight to the chapter.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BOSS_LOADOUT_RECOMMENDATIONS.map((rec) => {
            const ownedIds = rec.relicIds.filter((id) => unlocked.includes(id));
            const allOwned = ownedIds.length === rec.relicIds.length;
            const isEquippedNow = ownedIds.length > 0 && arraysMatch(equipped, ownedIds);

            return (
              <div
                key={rec.id}
                className="rounded-2xl marble-panel p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold" style={{ color: rec.accent }}>
                        {rec.focus}
                        {!allOwned && (
                          <span className="text-[#725a45] font-semibold">
                            {' '}· {ownedIds.length} / {rec.relicIds.length} owned
                          </span>
                        )}
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#241a12] mt-0.5">
                        {rec.name}
                      </h3>
                    </div>

                    <button
                      type="button"
                      disabled={ownedIds.length === 0 || isEquippedNow}
                      onClick={() => onApplyRelicLoadout(ownedIds)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                        isEquippedNow
                          ? 'bg-[#15803d]/15 text-[#15803d] cursor-default'
                          : ownedIds.length === 0
                            ? 'bg-[#d4c1a0] text-[#725a45] cursor-not-allowed'
                            : 'bronze-btn cursor-pointer'
                      }`}
                    >
                      {isEquippedNow
                        ? 'Active'
                        : allOwned
                          ? 'Apply Loadout'
                          : ownedIds.length === 1
                            ? 'Equip Owned'
                            : 'Unlock First'}
                    </button>
                  </div>

                  <p className="text-xs text-[#4a3728] mt-2 leading-relaxed">{rec.summary}</p>

                  {/* Paired Relics Summary */}
                  <div className="mt-3.5 pt-3 border-t border-[#b59461]/35 flex flex-wrap gap-x-5 gap-y-2">
                    {rec.relicIds.map((rid) => {
                      const def = getMinorRelicDef(rid);
                      if (!def) return null;
                      const Icon = RELIC_ICONS[rid];
                      const isOwned = unlocked.includes(rid);
                      const rank = getMinorRelicRank(progress, rid);
                      return (
                        <button
                          key={rid}
                          type="button"
                          onClick={() => setSelectedId(rid)}
                          className="inline-flex items-center gap-2 text-left group cursor-pointer"
                        >
                          <span
                            className="w-7 h-7 rounded-md flex items-center justify-center bg-[#efe3ce] border border-[#b59461]/60 shrink-0"
                            style={{ color: isOwned ? def.accent : '#725a45' }}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <div>
                            <div className="text-xs font-bold text-[#241a12] group-hover:text-[#164268] transition-colors">
                              {def.name}
                            </div>
                            <div className="text-[11px] text-[#725a45]">
                              {isOwned ? `Rank ${formatRomanRank(rank)}` : `Locked · ${def.ambrosiaCost}`}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Boss Chapter Navigation */}
                <div className="pt-3 border-t border-[#b59461]/35 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-[#725a45]">Best against:</span>
                  {rec.targetBosses.map((boss) => (
                    <button
                      key={boss.chapterId}
                      type="button"
                      onClick={() => onJumpToChapter(boss.chapterId)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#164268] hover:text-[#9c3f26] transition-colors cursor-pointer"
                    >
                      {boss.label}
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
