import { useEffect, useMemo, useState } from 'react';
import { Award, Check, Crown, Flame, Lock, Map, Shield, Sparkles, Square, Volume2 } from 'lucide-react';
import { ambient } from '../game/ambientAudio';
import { getCharacterArt } from '../game/assets';
import { sound } from '../game/audio';
import { CHAPTERS } from '../game/data/chapters';
import { PANTHEON_DEITIES, type PantheonDeityProfile } from '../game/data/pantheon';
import { devotionRank, OFFERING_AMBR_COST, OFFERING_DEVOTION_GAIN } from '../game/storage';
import type { PantheonDeityId, ProgressState } from '../game/types';
import { playVoice, stopVoice, type VoiceStatus } from '../game/voicePlayer';
import { VectorPortrait } from './VectorPortrait';
import { WeatherOverlay } from './WeatherOverlay';

interface PantheonViewProps {
  progress: ProgressState;
  onOfferAmbrosia: (deityId: PantheonDeityId) => void;
  onSelectPatron: (deityId: PantheonDeityId) => void;
  onJumpToChapter: (chapterId: string) => void;
  onBackToMap: () => void;
  embedded?: boolean;
}

type DossierTab = 'biography' | 'campaign' | 'ranks';

export function PantheonView({
  progress,
  onOfferAmbrosia,
  onSelectPatron,
  onJumpToChapter,
  onBackToMap,
  embedded = false,
}: PantheonViewProps) {
  const [selectedId, setSelectedId] = useState<PantheonDeityId>(progress.patronDeity ?? 'zeus');
  const [dossierTab, setDossierTab] = useState<DossierTab>('biography');
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [offeringNotice, setOfferingNotice] = useState<string | null>(null);

  const deity: PantheonDeityProfile = useMemo(
    () => PANTHEON_DEITIES.find((d) => d.id === selectedId) ?? PANTHEON_DEITIES[0],
    [selectedId]
  );

  const devotionPoints = progress.pantheonDevotion?.[deity.id] ?? 0;
  const currentRank = devotionRank(devotionPoints);
  const currentTier = currentRank > 0 ? deity.ranks[currentRank - 1] : null;
  const nextTier = currentRank < 5 ? deity.ranks[currentRank] : null;
  const isPatron = progress.patronDeity === deity.id;
  const isMaxed = devotionPoints >= 100;
  const canOffer = !isMaxed && progress.ambrosia >= OFFERING_AMBR_COST;

  const totalDevotion = useMemo(
    () =>
      PANTHEON_DEITIES.reduce(
        (sum, d) => sum + (progress.pantheonDevotion?.[d.id] ?? 0),
        0
      ),
    [progress.pantheonDevotion]
  );

  const relatedChapters = useMemo(
    () => CHAPTERS.filter((ch) => deity.chapterIds.includes(ch.id)),
    [deity.chapterIds]
  );

  // Sync live ambient region to the selected deity's domain while in the Pantheon
  useEffect(() => {
    ambient.setRegion(deity.ambientRegion, false);
  }, [deity.ambientRegion]);

  // Clean up any playing voice line on switch or unmount
  useEffect(() => {
    stopVoice();
    setVoiceStatus('idle');
    setOfferingNotice(null);
    return () => {
      stopVoice();
    };
  }, [deity.id]);

  const handleToggleVoice = () => {
    if (voiceStatus === 'playing' || voiceStatus === 'loading') {
      stopVoice();
      setVoiceStatus('idle');
      return;
    }
    void playVoice(deity.decreeLine, {
      onStatus: (status) => {
        setVoiceStatus(status);
      },
      onEnded: () => {
        setVoiceStatus('idle');
      },
    });
  };

  const handleMakeOffering = () => {
    if (!canOffer) return;
    const prevRank = devotionRank(devotionPoints);
    const nextPoints = Math.min(100, devotionPoints + OFFERING_DEVOTION_GAIN);
    const nextRank = devotionRank(nextPoints);
    onOfferAmbrosia(deity.id);
    if (nextRank > prevRank) {
      sound.playVictory();
      const promoted = deity.ranks[nextRank - 1];
      setOfferingNotice(`Reached Rank ${nextRank}: ${promoted.title} (${promoted.boonSummary})`);
    } else {
      sound.playShieldReflect();
      setOfferingNotice(`+${OFFERING_DEVOTION_GAIN} Devotion offered to ${deity.name}.`);
    }
  };

  const art = getCharacterArt(deity.sprite);

  return (
    <div className={embedded ? 'relative' : 'relative max-w-[1180px] mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-20 md:pb-8'}>
      {!embedded && (
        <WeatherOverlay
          preset={deity.weatherPreset}
          theme={deity.weatherTheme}
          variant="fullscreen"
          opacity={0.78}
          className="!z-0"
        />
      )}

      <div className="relative z-10">
        {/* Header Row */}
        {!embedded && (
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 sm:pb-5 border-b-2 border-[#b59461]/60">
            <div>
              <p className="text-[11px] sm:text-xs font-bold text-[#9c3f26] tabular-nums">
                Pantheon Devotion {totalDevotion} / 400 · {progress.ambrosia} Ambrosia available
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#241a12] leading-tight">
                The Olympian Pantheon
              </h1>
            </div>
            <button
              type="button"
              onClick={onBackToMap}
              className="px-4 py-2 rounded-lg marble-panel text-xs font-bold text-[#241a12] whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
            >
              Back to Map
            </button>
          </div>
        )}

        {embedded && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-[#725a45]">
            <span className="font-semibold">
              Swear a patron god and offer Ambrosia to raise permanent devotion ranks.
            </span>
            <span className="font-bold text-[#164268] tabular-nums">
              Total Devotion {totalDevotion} / 400
            </span>
          </div>
        )}

        {/* Four Pillars Deity Selector Strip */}
        <div
          className={`${embedded ? '' : 'mt-4 '}grid grid-cols-2 lg:grid-cols-4 gap-3`}
          role="tablist"
          aria-label="Select an Olympian deity"
        >
          {PANTHEON_DEITIES.map((d) => {
            const pts = progress.pantheonDevotion?.[d.id] ?? 0;
            const rank = devotionRank(pts);
            const selected = d.id === deity.id;
            const patron = progress.patronDeity === d.id;
            const thumb = getCharacterArt(d.sprite);

            return (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  sound.playUiClick();
                  setSelectedId(d.id);
                }}
                className={`rounded-xl p-3 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  selected
                    ? 'bg-[#164268] text-[#fbf6ec] border-2 border-[#e5b23c] shadow-lg'
                    : 'marble-panel text-[#241a12] hover:brightness-97'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {thumb ? (
                    <div
                      className="w-12 h-12 rounded-lg overflow-hidden border-2 border-[#6b4310] shrink-0 relative"
                      style={{ backgroundColor: d.bgTone }}
                    >
                      <img
                        src={thumb.url}
                        alt={d.name}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${thumb.filterClass ?? ''}`}
                        style={{ objectPosition: thumb.objectPosition }}
                      />
                    </div>
                  ) : (
                    <VectorPortrait
                      sprite={d.sprite}
                      size={48}
                      bg={d.bgTone}
                      animate={selected}
                      auraColor={d.accent}
                      showLaurels={selected}
                      className="border-2 border-[#6b4310] shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-display text-base sm:text-lg font-bold leading-tight truncate">
                        {d.name}
                      </span>
                      {patron && (
                        <Crown
                          className={`w-4 h-4 shrink-0 ${
                            selected ? 'text-[#e5b23c]' : 'text-[#9c3f26]'
                          }`}
                          aria-label="Active patron"
                        />
                      )}
                    </div>
                    <div
                      className={`text-[11px] font-semibold truncate ${
                        selected ? 'text-[#bae6fd]' : 'text-[#725a45]'
                      }`}
                    >
                      {d.domain.split('·')[0].split(',')[0]} · Rank {rank}/5
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold tabular-nums mb-1">
                    <span className={selected ? 'text-[#fde68a]' : 'text-[#4a3728]'}>
                      {rank > 0 ? d.ranks[rank - 1].title : 'Unpledged'}
                    </span>
                    <span className={selected ? 'text-[#fbf6ec]' : 'text-[#164268]'}>
                      {pts}/100
                    </span>
                  </div>
                  <div
                    className={`h-1.5 rounded-full overflow-hidden ${
                      selected ? 'bg-[#fbf6ec]/20' : 'bg-[#241a12]/15'
                    }`}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#c99224] to-[#fde68a] transition-all duration-300"
                      style={{ width: `${pts}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Main 2-Column Interactive Dossier */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Column: Sacred Portrait, Voice Decree & Devotion Shrine */}
          <div className="lg:col-span-5 rounded-2xl marble-panel overflow-hidden flex flex-col justify-between">
            <div>
              {/* Portrait Banner */}
              <div
                className="relative h-64 sm:h-72 w-full overflow-hidden flex items-end"
                style={{
                  background: `radial-gradient(circle at 50% 30%, ${deity.accent}dd 0%, #1a120b 78%)`,
                }}
              >
                {art ? (
                  <img
                    src={art.url}
                    alt={`${deity.name}, ${deity.epithet}`}
                    referrerPolicy="no-referrer"
                    className={`absolute inset-0 w-full h-full object-cover portrait-art-breathe ${art.filterClass ?? ''}`}
                    style={{ objectPosition: art.objectPosition }}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <VectorPortrait
                      sprite={deity.sprite}
                      size={180}
                      bg="transparent"
                      accentRings
                      animate
                      auraColor={deity.accent}
                      showLaurels
                      className="border-0 rounded-none"
                    />
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#120c07]/95 via-[#120c07]/30 to-transparent"
                />

                <div className="relative z-10 w-full p-4 sm:p-5 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#fde68a]">
                      {deity.lineage}
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fbf6ec] leading-tight">
                      {deity.name}
                    </h2>
                    <p className="text-xs font-medium text-[#e7dac2] mt-0.5">
                      {deity.epithet}
                    </p>
                  </div>

                  {/* Voice Decree Replay Button */}
                  <button
                    type="button"
                    onClick={handleToggleVoice}
                    disabled={progress.muted && voiceStatus !== 'playing'}
                    aria-label={
                      voiceStatus === 'playing'
                        ? `Stop ${deity.name}'s decree`
                        : `Hear ${deity.name}'s spoken decree`
                    }
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#120c07]/85 hover:bg-[#9c3f26] text-[#fbf6ec] border border-[#e5b23c]/70 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {voiceStatus === 'playing' ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Stop</span>
                        <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                          <span className="w-0.5 h-full bg-[#fde68a] voice-bar" />
                          <span
                            className="w-0.5 h-full bg-[#fde68a] voice-bar"
                            style={{ animationDelay: '0.18s' }}
                          />
                          <span
                            className="w-0.5 h-full bg-[#fde68a] voice-bar"
                            style={{ animationDelay: '0.36s' }}
                          />
                        </span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-[#fde68a]" />
                        <span>Hear Decree</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Shrine Devotion Tracker */}
              <div className="p-4 sm:p-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-[#241a12] tabular-nums">
                    <span>
                      Devotion Rank {currentRank} of 5 ·{' '}
                      <span className="text-[#9c3f26]">
                        {currentTier ? currentTier.title : 'Initiate'}
                      </span>
                    </span>
                    <span className="text-[#164268]">{devotionPoints} / 100</span>
                  </div>

                  {/* Five-Step Rank Track */}
                  <div className="mt-2 grid grid-cols-5 gap-1.5" aria-hidden="true">
                    {deity.ranks.map((tier) => {
                      const reached = devotionPoints >= tier.threshold;
                      const partial =
                        !reached &&
                        devotionPoints > tier.threshold - 20 &&
                        devotionPoints < tier.threshold;
                      const fillPct = reached
                        ? 100
                        : partial
                          ? ((devotionPoints - (tier.threshold - 20)) / 20) * 100
                          : 0;
                      return (
                        <div
                          key={tier.rank}
                          className="h-2.5 rounded-sm bg-[#d4c1a0] border border-[#6b4310]/40 overflow-hidden"
                        >
                          <div
                            className="h-full bg-gradient-to-r from-[#c99224] to-[#e5b23c] transition-all duration-300"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Active Combat Boon Summary */}
                <div className="pt-3 border-t border-[#b59461]/50 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#241a12] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#164268]" />
                      {deity.combatBoonName}
                    </span>
                    <span className="font-bold text-[#164268] tabular-nums">
                      {currentTier ? currentTier.boonSummary : 'Rank I unlocks at 20'}
                    </span>
                  </div>
                  <p className="text-xs text-[#4a3728] leading-relaxed">
                    {deity.combatBoonFormula}
                  </p>
                  {nextTier && (
                    <p className="text-[11px] font-semibold text-[#725a45] tabular-nums">
                      Next rank ({nextTier.threshold} Devotion): {nextTier.title} — {nextTier.boonSummary}
                    </p>
                  )}
                </div>

                {offeringNotice && (
                  <p
                    role="status"
                    className="text-xs font-bold text-[#15803d] pt-1"
                  >
                    {offeringNotice}
                  </p>
                )}
              </div>
            </div>

            {/* Shrine Actions */}
            <div className="p-4 sm:p-5 pt-0 space-y-2.5">
              <button
                type="button"
                disabled={!canOffer}
                onClick={handleMakeOffering}
                className={`w-full py-2.5 px-4 rounded-lg text-sm font-bold tabular-nums inline-flex items-center justify-center gap-2 ${
                  isMaxed
                    ? 'bg-[#15803d] text-[#fbf6ec] cursor-default'
                    : canOffer
                      ? 'bronze-btn cursor-pointer'
                      : 'bg-[#d4c1a0] text-[#725a45] border-2 border-[#a8957a] cursor-not-allowed'
                }`}
              >
                <Flame className="w-4 h-4 shrink-0" />
                {isMaxed
                  ? 'Exalted Devotion Reached'
                  : progress.ambrosia < OFFERING_AMBR_COST
                    ? `Need ${OFFERING_AMBR_COST} Ambrosia for Offering`
                    : `Offer ${OFFERING_AMBR_COST} Ambrosia (+${OFFERING_DEVOTION_GAIN} Devotion)`}
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  onSelectPatron(deity.id);
                }}
                className={`w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isPatron
                    ? 'bg-[#164268] text-[#fbf6ec] border-2 border-[#e5b23c]'
                    : 'bg-[#faf4e7] text-[#241a12] border-2 border-[#b59461] hover:bg-[#efe2ca]'
                }`}
              >
                {isPatron ? (
                  <>
                    <Check className="w-4 h-4 text-[#fde68a]" />
                    <span>Sworn Patron · {deity.patronFavor}</span>
                  </>
                ) : (
                  <>
                    <Crown className="w-4 h-4 text-[#9c3f26]" />
                    <span>Pledge Patronage to {deity.name}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Lore Biographies, Campaign Ties & Rank Ledger */}
          <div className="lg:col-span-7 rounded-2xl marble-panel p-5 sm:p-6 flex flex-col justify-between">
            <div>
              {/* Dossier Section Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#b59461]/55">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#e7dac2] border border-[#b59461]">
                  {[
                    { id: 'biography' as const, label: 'Mythic Biography' },
                    { id: 'campaign' as const, label: 'Campaign Role' },
                    { id: 'ranks' as const, label: 'Devotion Ranks' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDossierTab(t.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        dossierTab === t.id
                          ? 'bg-[#9c3f26] text-[#fbf6ec]'
                          : 'text-[#4a3728] hover:text-[#241a12]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <span className="text-[11px] font-semibold text-[#725a45]">
                  {deity.sources}
                </span>
              </div>

              {dossierTab === 'biography' && (
                <div className="mt-5 space-y-5">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#241a12]">
                      Sacred Record
                    </h3>
                    <p className="mt-1.5 text-sm text-[#3c2d20] leading-relaxed">
                      {deity.overview}
                    </p>
                  </div>

                  {/* Key Mythic Attributes (clean unboxed metadata) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#b59461]/45 text-xs">
                    <div>
                      <div className="font-bold text-[#725a45]">Domain & Authority</div>
                      <div className="font-semibold text-[#241a12] mt-0.5">{deity.domain}</div>
                    </div>
                    <div>
                      <div className="font-bold text-[#725a45]">Seat of Power</div>
                      <div className="font-semibold text-[#241a12] mt-0.5">{deity.seat}</div>
                    </div>
                    <div>
                      <div className="font-bold text-[#725a45]">Regalia & Arms</div>
                      <div className="font-semibold text-[#241a12] mt-0.5">{deity.regalia}</div>
                    </div>
                    <div>
                      <div className="font-bold text-[#725a45]">Sacred Emblems</div>
                      <div className="font-semibold text-[#241a12] mt-0.5">{deity.sacredAnimal}</div>
                    </div>
                  </div>

                  {/* Three Biographical Chronicles */}
                  <div className="pt-4 border-t border-[#b59461]/45 space-y-4">
                    <h3 className="font-display text-base font-bold text-[#241a12]">
                      Mythic Chronicles
                    </h3>
                    {deity.biography.map((ep, idx) => (
                      <article
                        key={ep.heading}
                        className="pb-3.5 border-b border-[#b59461]/30 last:border-b-0 last:pb-0"
                      >
                        <div className="text-[11px] font-bold text-[#9c3f26] tabular-nums">
                          0{idx + 1}. {ep.era}
                        </div>
                        <h4 className="font-display text-base font-bold text-[#241a12] mt-0.5">
                          {ep.heading}
                        </h4>
                        <p className="mt-1 text-xs sm:text-sm text-[#3c2d20] leading-relaxed">
                          {ep.summary}
                        </p>
                      </article>
                    ))}
                  </div>

                  {/* Spoken Quote Excerpt */}
                  <div className="pt-3 border-t border-[#b59461]/45">
                    <div className="text-[11px] font-bold text-[#725a45]">
                      Voice from the Chronicle · {deity.decreeLine.speaker}
                    </div>
                    <p className="mt-1 font-display text-sm sm:text-base italic text-[#241a12] leading-relaxed">
                      “{deity.decreeLine.text}”
                    </p>
                  </div>
                </div>
              )}

              {dossierTab === 'campaign' && (
                <div className="mt-5 space-y-4">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#241a12]">
                      Deeds Across the Six Acts
                    </h3>
                    <p className="mt-1 text-sm text-[#3c2d20] leading-relaxed">
                      {deity.campaignNotes}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-[#164268]">
                      Clearing chapters linked to {deity.name} grants automatic Devotion (+10 on first clear, or +20 when sworn as your active Patron).
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#b59461]/45 space-y-2.5">
                    {relatedChapters.map((ch) => {
                      const cleared = progress.completedIds.includes(ch.id);
                      const unlocked = !ch.requiresId || progress.completedIds.includes(ch.requiresId);
                      return (
                        <div
                          key={ch.id}
                          className="rounded-xl p-3.5 bg-[#faf4e7]/85 border border-[#b59461]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold tabular-nums">
                              {cleared ? (
                                <Check className="w-3.5 h-3.5 text-[#15803d] shrink-0" />
                              ) : unlocked ? (
                                <Shield className="w-3.5 h-3.5 text-[#9c3f26] shrink-0" />
                              ) : (
                                <Lock className="w-3.5 h-3.5 text-[#725a45] shrink-0" />
                              )}
                              <span className={cleared ? 'text-[#15803d]' : 'text-[#9c3f26]'}>
                                {cleared ? 'Completed' : unlocked ? 'Available' : 'Locked'}
                              </span>
                              <span aria-hidden="true" className="text-[#725a45]">·</span>
                              <span className="text-[#725a45]">
                                {ch.order}. {ch.actLabel} · {ch.location}
                              </span>
                            </div>
                            <div className="font-display text-base font-bold text-[#241a12] mt-0.5">
                              {ch.title}
                            </div>
                            <p className="text-xs text-[#4a3728]">{ch.subtitle}</p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onJumpToChapter(ch.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e7dac2] hover:bg-[#9c3f26] text-xs font-bold text-[#241a12] hover:text-[#fbf6ec] border border-[#b59461] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                          >
                            <Map className="w-3.5 h-3.5" />
                            View on Map
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {dossierTab === 'ranks' && (
                <div className="mt-5 space-y-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#241a12]">
                      Five Ranks of Devotion
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-[#4a3728]">
                      Devotion bonuses apply passively to every hero in combat and stack across all four deities.
                    </p>
                  </div>

                  <div className="pt-2 space-y-2.5">
                    {deity.ranks.map((tier) => {
                      const unlocked = devotionPoints >= tier.threshold;
                      return (
                        <div
                          key={tier.rank}
                          className={`rounded-xl p-3.5 border transition-colors ${
                            unlocked
                              ? 'bg-[#faf4e7] border-[#c99224]'
                              : 'bg-[#e7dac2]/55 border-[#b59461]/50 opacity-85'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {unlocked ? (
                                <Award className="w-4 h-4 text-[#15803d] shrink-0" />
                              ) : (
                                <Lock className="w-4 h-4 text-[#725a45] shrink-0" />
                              )}
                              <span className="font-display text-sm sm:text-base font-bold text-[#241a12]">
                                Rank {tier.rank} · {tier.title}
                              </span>
                            </div>
                            <span
                              className={`text-xs font-bold tabular-nums ${
                                unlocked ? 'text-[#15803d]' : 'text-[#725a45]'
                              }`}
                            >
                              {unlocked ? 'Unlocked' : `${tier.threshold} Devotion`}
                            </span>
                          </div>
                          <div className="mt-1 text-xs font-bold text-[#164268] tabular-nums">
                            {tier.boonSummary}
                          </div>
                          <p className="mt-0.5 text-xs text-[#4a3728]">{tier.loreNote}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quiet Footer Guidance */}
            <div className="mt-6 pt-4 border-t border-[#b59461]/45 flex flex-wrap items-center justify-between gap-2 text-xs text-[#725a45]">
              <span>
                Earn Devotion through Ambrosia offerings or conquering chapters on the Greece Map.
              </span>
              <span className="font-bold text-[#241a12] tabular-nums">
                Rank {currentRank}/5 Active
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
