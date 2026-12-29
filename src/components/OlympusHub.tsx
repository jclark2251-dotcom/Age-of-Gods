import { useState } from 'react';
import { Award, Check, ChevronRight, Crown, Flame, Gem, Hammer, Lock, RotateCcw, Shield } from 'lucide-react';
import { getCharacterArt } from '../game/assets';
import { MASTERY_PERKS, type MasteryPerk } from '../game/data/mastery';
import { MAX_EQUIPPED_MINOR_RELICS, type MinorRelicDef } from '../game/data/minorRelics';
import { PANTHEON_DEITIES } from '../game/data/pantheon';
import { BLESSINGS, RELICS, STYX_OATHS } from '../game/data/upgrades';
import { upgradeCost } from '../game/storage';
import type { MinorRelicId, PantheonDeityId, ProgressState, StyxOathId } from '../game/types';
import { HeroMasteryTree } from './HeroMasteryTree';
import { PantheonView } from './PantheonView';
import { RelicVault } from './RelicVault';
import { VectorPortrait } from './VectorPortrait';
import { WeatherOverlay } from './WeatherOverlay';

interface OlympusHubProps {
  progress: ProgressState;
  initialTab?: HubTab;
  onUpgrade: (stat: 'weaponRank' | 'healthRank' | 'energyRank') => void;
  onSelectOath: (oath: StyxOathId) => void;
  onResetSave: () => void;
  onUnlockMastery: (perk: MasteryPerk) => void;
  onRefundMastery: () => void;
  onOfferAmbrosia: (deityId: PantheonDeityId) => void;
  onSelectPatron: (deityId: PantheonDeityId) => void;
  onUnlockMinorRelic: (relic: MinorRelicDef) => void;
  onUpgradeMinorRelic: (id: MinorRelicId) => void;
  onToggleEquipMinorRelic: (id: MinorRelicId) => void;
  onReplaceMinorRelicSlot: (slotIndex: number, id: MinorRelicId) => void;
  onApplyRelicLoadout: (relicIds: MinorRelicId[]) => void;
  onSaveRelicLoadout: (slotId: string, name: string, relicIds: MinorRelicId[]) => void;
  onJumpToChapter: (chapterId: string) => void;
  onBackToMap: () => void;
}

export type HubTab = 'home' | 'forge' | 'vault' | 'mastery' | 'pantheon' | 'loadout';

export function OlympusHub({
  progress,
  initialTab = 'home',
  onUpgrade,
  onSelectOath,
  onResetSave,
  onUnlockMastery,
  onRefundMastery,
  onOfferAmbrosia,
  onSelectPatron,
  onUnlockMinorRelic,
  onUpgradeMinorRelic,
  onToggleEquipMinorRelic,
  onReplaceMinorRelicSlot,
  onApplyRelicLoadout,
  onSaveRelicLoadout,
  onJumpToChapter,
  onBackToMap,
}: OlympusHubProps) {
  const [tab, setTab] = useState<HubTab>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);

  const totalDevotion = PANTHEON_DEITIES.reduce(
    (sum, d) => sum + (progress.pantheonDevotion?.[d.id] ?? 0),
    0
  );
  const patronDeity = PANTHEON_DEITIES.find((d) => d.id === progress.patronDeity);
  const activeOath = STYX_OATHS.find((o) => o.id === progress.activeOath);
  const totalForgeRanks = progress.weaponRank + progress.healthRank + progress.energyRank;
  const unlockedMasteryCount = (progress.unlockedMasteryPerks ?? []).length;
  const equippedMinorCount = (progress.equippedMinorRelics ?? []).length;

  const stats = [
    {
      key: 'weaponRank' as const,
      label: 'Olympian Might',
      desc: '+4 base attack damage across all heroes.',
      rank: progress.weaponRank,
      currentValue: `${21 + progress.weaponRank * 4} damage`,
    },
    {
      key: 'healthRank' as const,
      label: 'Vitality of Ambrosia',
      desc: '+16 maximum health in every chapter.',
      rank: progress.healthRank,
      currentValue: `${100 + progress.healthRank * 16} HP`,
    },
    {
      key: 'energyRank' as const,
      label: 'Storm Capacity',
      desc: '+8 max energy and +8% faster wheel charge.',
      rank: progress.energyRank,
      currentValue: `${100 + progress.energyRank * 8} energy`,
    },
  ];

  const tabs: Array<{ id: HubTab; label: string; icon: typeof Flame }> = [
    { id: 'home', label: 'Home', icon: Flame },
    { id: 'forge', label: 'Forge', icon: Hammer },
    { id: 'vault', label: 'Relic Vault', icon: Gem },
    { id: 'mastery', label: 'Mastery', icon: Award },
    { id: 'pantheon', label: 'Pantheon', icon: Crown },
    { id: 'loadout', label: 'Loadout', icon: Shield },
  ];

  return (
    <div className="relative max-w-[1160px] mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 md:pb-10">
      <WeatherOverlay
        preset={tab === 'loadout' ? 'underworld_embers' : 'olympus_storm'}
        theme={tab === 'loadout' ? 'styx' : 'thessaly'}
        variant="fullscreen"
        opacity={0.55}
        className="!z-0"
      />
      <div className="relative z-10">
        {/* Clean App Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#b59461]/55">
          <div>
            <p className="text-xs font-semibold text-[#725a45] tabular-nums">
              <span className="text-[#9c3f26] font-bold">{progress.ambrosia} Ambrosia</span>
              <span aria-hidden="true"> · </span>
              <span>Patron: {patronDeity?.name ?? 'Zeus'}</span>
              <span aria-hidden="true"> · </span>
              <span>{progress.completedIds.length} / 15 cleared</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#241a12] leading-tight mt-0.5">
              Mount Olympus
            </h1>
          </div>

          <button
            type="button"
            onClick={onBackToMap}
            className="px-3.5 py-2 rounded-lg marble-panel text-xs font-bold text-[#241a12] whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer hover:brightness-97 transition"
          >
            Back to Map
          </button>
        </div>

        {/* Clean 5-Tab Navigation Bar */}
        <div
          className="mt-4 flex items-center gap-1 p-1 rounded-xl bg-[#e7dac2] border border-[#b59461] w-full sm:w-fit overflow-x-auto"
          role="tablist"
          aria-label="Olympus sections"
        >
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#9c3f26] text-[#fbf6ec] shadow-sm'
                    : 'text-[#4a3728] hover:text-[#241a12] hover:bg-[#f6eedf]/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          {/* Home Dashboard: Simple App-like Hub Cards */}
          {tab === 'home' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {[
                  {
                    id: 'forge' as const,
                    title: 'Forge',
                    stat: `${totalForgeRanks} / 15 ranks`,
                    desc: 'Boost attack, health, and storm energy with Ambrosia.',
                    icon: Hammer,
                    accent: '#9c3f26',
                  },
                  {
                    id: 'vault' as const,
                    title: 'Relic Vault',
                    stat: `${equippedMinorCount} / ${MAX_EQUIPPED_MINOR_RELICS} equipped`,
                    desc: 'Equip up to two minor relics for passive combat buffs.',
                    icon: Gem,
                    accent: '#6b21a8',
                  },
                  {
                    id: 'mastery' as const,
                    title: 'Mastery',
                    stat: `${unlockedMasteryCount} / ${MASTERY_PERKS.length} perks`,
                    desc: 'Unlock passive lifesteal, crit power, and resistances.',
                    icon: Award,
                    accent: '#b45309',
                  },
                  {
                    id: 'pantheon' as const,
                    title: 'Pantheon',
                    stat: `${totalDevotion} devotion`,
                    desc: `Patron: ${patronDeity?.name ?? 'Zeus'}. Offer Ambrosia for favors.`,
                    icon: Crown,
                    accent: '#164268',
                  },
                  {
                    id: 'loadout' as const,
                    title: 'Loadout',
                    stat: `${activeOath?.label ?? 'Nike'} · ${progress.unlockedRelics.length}/${RELICS.length} relics`,
                    desc: 'Equip your active Styx oath and review earned blessings.',
                    icon: Shield,
                    accent: '#4a3728',
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setTab(card.id)}
                      className="group rounded-2xl marble-panel p-5 text-left flex flex-col justify-between gap-4 hover:-translate-y-0.5 hover:border-[#9c3f26] transition cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#efe3ce] border border-[#b59461]/70"
                            style={{ color: card.accent }}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <ChevronRight className="w-4 h-4 text-[#8c745d] group-hover:text-[#9c3f26] group-hover:translate-x-0.5 transition" />
                        </div>
                        <h2 className="font-display text-xl font-bold text-[#241a12] mt-3">
                          {card.title}
                        </h2>
                        <p className="text-xs font-bold tabular-nums mt-0.5" style={{ color: card.accent }}>
                          {card.stat}
                        </p>
                        <p className="text-xs text-[#4a3728] mt-2 leading-relaxed">
                          {card.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Compact Hearth Note & Save Controls */}
              <div className="rounded-2xl marble-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  {(() => {
                    const art = getCharacterArt('hestia');
                    return art ? (
                      <div className="w-14 h-14 rounded-xl overflow-hidden border-2 border-[#6b4310] bg-[#7a2d19] shrink-0">
                        <img
                          src={art.url}
                          alt="Hestia"
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover ${art.filterClass ?? ''}`}
                          style={{ objectPosition: art.objectPosition }}
                        />
                      </div>
                    ) : (
                      <VectorPortrait sprite="hestia" size={56} bg="#7a2d19" className="border-2 border-[#6b4310] shrink-0" />
                    );
                  })()}
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[#241a12]">
                      Progress Saves Automatically
                    </h3>
                    <p className="text-xs text-[#4a3728] mt-0.5 max-w-xl leading-relaxed">
                      Every upgrade, mastery perk, patron rank, oath, and relic carries across Zeus, Perseus, Hercules, Theseus, Odysseus, and Jason.
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#e7dac2] hover:bg-[#9c3f26] text-xs font-bold text-[#4a3728] hover:text-[#fbf6ec] border border-[#b59461] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Save
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onResetSave();
                          setConfirmReset(false);
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#9c3f26] text-[#fbf6ec] text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-3 py-2 rounded-lg bg-[#e7dac2] text-[#4a3728] text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Forge Tab */}
          {tab === 'forge' && (
            <div>
              <div className="flex items-center gap-4 mb-5">
                {(() => {
                  const art = getCharacterArt('cyclops_smith');
                  return art ? (
                    <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-[#6b4310] bg-[#5c3a21] shadow-md shrink-0">
                      <img
                        src={art.url}
                        alt="The Cyclopes"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${art.filterClass ?? ''}`}
                        style={{ objectPosition: art.objectPosition }}
                      />
                    </div>
                  ) : (
                    <VectorPortrait sprite="cyclops_smith" size={64} bg="#5c3a21" className="border-2 border-[#6b4310]" />
                  );
                })()}
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#241a12]">Cyclopes’ Forge</h2>
                  <p className="text-xs sm:text-sm text-[#4a3728]">
                    Spend Ambrosia to permanently boost core stats for every hero.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {stats.map((s) => {
                  const cost = upgradeCost(s.rank);
                  const maxed = s.rank >= 5;
                  const canAfford = progress.ambrosia >= cost && !maxed;
                  return (
                    <div key={s.key} className="rounded-2xl marble-panel p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                          <span className="text-[#725a45]">Rank {s.rank} / 5</span>
                          <span className="text-[#164268]">{s.currentValue}</span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-[#241a12] mt-2">{s.label}</h3>
                        <p className="text-xs sm:text-sm text-[#4a3728] mt-1.5">{s.desc}</p>
                        <div className="mt-4 flex gap-1.5">
                          {[0, 1, 2, 3, 4].map((i) => (
                            <div
                              key={i}
                              className={`h-2 flex-1 rounded-sm border border-[#6b4310]/40 ${
                                i < s.rank ? 'bg-[#c99224]' : 'bg-[#d4c1a0]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgrade(s.key)}
                        className={`mt-5 w-full py-2.5 rounded-lg text-xs sm:text-sm font-bold tabular-nums whitespace-nowrap ${
                          maxed
                            ? 'bg-[#15803d] text-[#fbf6ec] cursor-default'
                            : canAfford
                              ? 'bronze-btn cursor-pointer'
                              : 'bg-[#d4c1a0] text-[#725a45] border-2 border-[#a8957a] cursor-not-allowed'
                        }`}
                      >
                        {maxed ? 'Maxed Out' : `Upgrade · ${cost} Ambrosia`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Relic Vault Tab */}
          {tab === 'vault' && (
            <RelicVault
              progress={progress}
              onUnlockMinorRelic={onUnlockMinorRelic}
              onUpgradeMinorRelic={onUpgradeMinorRelic}
              onToggleEquipMinorRelic={onToggleEquipMinorRelic}
              onReplaceMinorRelicSlot={onReplaceMinorRelicSlot}
              onApplyRelicLoadout={onApplyRelicLoadout}
              onSaveRelicLoadout={onSaveRelicLoadout}
              onJumpToChapter={onJumpToChapter}
            />
          )}

          {/* Hero Mastery Tree Tab */}
          {tab === 'mastery' && (
            <HeroMasteryTree
              progress={progress}
              onUnlockMastery={onUnlockMastery}
              onRefundMastery={onRefundMastery}
              onOpenPantheon={() => setTab('pantheon')}
            />
          )}

          {/* Embedded Pantheon Tab */}
          {tab === 'pantheon' && (
            <PantheonView
              embedded
              progress={progress}
              onOfferAmbrosia={onOfferAmbrosia}
              onSelectPatron={onSelectPatron}
              onJumpToChapter={onJumpToChapter}
              onBackToMap={onBackToMap}
            />
          )}

          {/* Unified Loadout Tab: Styx Oaths + Blessings + Relics */}
          {tab === 'loadout' && (
            <div className="space-y-8">
              {/* Styx Oaths */}
              <section>
                <div className="mb-3.5">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#241a12]">
                    Active Styx Oath
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4a3728] mt-0.5">
                    Pick one active surge for every hero’s Ability Wheel.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {STYX_OATHS.map((oath) => {
                    const active = progress.activeOath === oath.id;
                    return (
                      <button
                        key={oath.id}
                        type="button"
                        onClick={() => onSelectOath(oath.id)}
                        className={`rounded-xl p-4 text-left transition cursor-pointer flex flex-col justify-between ${
                          active
                            ? 'bg-[#164268] text-[#fbf6ec] border-2 border-[#e5b23c] shadow-lg'
                            : 'marble-panel text-[#241a12] hover:brightness-97'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-base font-bold">{oath.label}</span>
                            <span className={`text-[11px] font-bold shrink-0 ${active ? 'text-[#e5b23c]' : 'text-[#9c3f26]'}`}>
                              {active ? (
                                <span className="inline-flex items-center gap-0.5">
                                  <Check className="w-3.5 h-3.5" /> Active
                                </span>
                              ) : (
                                'Equip'
                              )}
                            </span>
                          </div>
                          <p className={`text-[11px] font-semibold mt-1 ${active ? 'text-[#bae6fd]' : 'text-[#164268]'}`}>
                            {oath.deity} · {oath.effect}
                          </p>
                          <p className={`text-xs mt-1.5 leading-relaxed ${active ? 'text-[#e2e8f0]' : 'text-[#4a3728]'}`}>
                            {oath.shortDesc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Olympian Blessings */}
              <section>
                <div className="flex items-baseline justify-between gap-2 mb-3.5">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#241a12]">
                    Olympian Blessings
                  </h2>
                  <span className="text-xs font-bold text-[#725a45] tabular-nums">
                    {progress.unlockedBlessings.length} / {BLESSINGS.length} unlocked
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {BLESSINGS.map((b) => {
                    const has = progress.unlockedBlessings.includes(b.id);
                    return (
                      <div
                        key={b.id}
                        className={`rounded-xl p-4 ${has ? 'marble-panel' : 'bg-[#e7dac2]/55 border border-[#b59461]/50 opacity-80'}`}
                      >
                        <div className="flex items-center gap-3">
                          {(() => {
                            const godArt = getCharacterArt(b.sprite);
                            return godArt ? (
                              <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#6b4310] bg-[#164268] shrink-0">
                                <img
                                  src={godArt.url}
                                  alt={b.god}
                                  referrerPolicy="no-referrer"
                                  className={`w-full h-full object-cover ${godArt.filterClass ?? ''}`}
                                  style={{ objectPosition: godArt.objectPosition }}
                                />
                              </div>
                            ) : (
                              <VectorPortrait sprite={b.sprite} size={48} bg="#164268" className="border border-[#6b4310]" />
                            );
                          })()}
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[#725a45] flex items-center gap-1">
                              {has ? <Check className="w-3 h-3 text-[#15803d]" /> : <Lock className="w-3 h-3" />}
                              {b.god}
                            </div>
                            <div className="font-display text-base font-bold text-[#241a12] truncate">{b.label}</div>
                          </div>
                        </div>
                        <p className="mt-2.5 text-xs font-bold text-[#164268]">{b.effect}</p>
                        <p className="mt-1 text-xs text-[#4a3728] leading-relaxed">{b.description}</p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Mythic Relics */}
              <section>
                <div className="flex items-baseline justify-between gap-2 mb-3.5">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#241a12]">
                    Mythic Relics
                  </h2>
                  <span className="text-xs font-bold text-[#725a45] tabular-nums">
                    {progress.unlockedRelics.length} / {RELICS.length} claimed
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {RELICS.map((r) => {
                    const has = progress.unlockedRelics.includes(r.id);
                    return (
                      <div
                        key={r.id}
                        className={`rounded-xl p-4 ${has ? 'marble-panel' : 'bg-[#e7dac2]/55 border border-[#b59461]/50 opacity-75'}`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-[#725a45]">
                          <span>{r.era}</span>
                          <span className={has ? 'text-[#15803d]' : ''}>{has ? 'Claimed' : 'Locked'}</span>
                        </div>
                        <div className="font-display text-base font-bold text-[#241a12] mt-1">{r.label}</div>
                        <p className="text-xs text-[#4a3728] mt-1">{r.effect}</p>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
