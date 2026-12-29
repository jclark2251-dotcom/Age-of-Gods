import {
  DEFAULT_RELIC_LOADOUTS,
  getMinorRelicDef,
  getMinorRelicRank,
  getMinorRelicUpgradeCost,
  MAX_EQUIPPED_MINOR_RELICS,
  MAX_MINOR_RELIC_RANK,
  MAX_SAVED_RELIC_LOADOUTS,
  STARTER_MINOR_RELIC_IDS,
  VALID_MINOR_RELIC_IDS,
} from './data/minorRelics';
import type {
  BlessingId,
  ChapterReward,
  MinorRelicId,
  PantheonDeityId,
  ProgressState,
  RelicId,
  RelicLoadoutPreset,
} from './types';

const STORAGE_KEY = 'age_of_gods_save_v1';

export const DEFAULT_PANTHEON_DEVOTION: Record<PantheonDeityId, number> = {
  zeus: 20,
  hera: 0,
  poseidon: 0,
  hades: 0,
};

export const DEFAULT_PROGRESS: ProgressState = {
  completedIds: [],
  ambrosia: 15,
  weaponRank: 0,
  healthRank: 0,
  energyRank: 0,
  unlockedBlessings: [],
  unlockedRelics: [],
  activeOath: 'nike',
  forgeUnlocked: false,
  styxUnlocked: false,
  totalDefeated: 0,
  muted: false,
  pantheonDevotion: { ...DEFAULT_PANTHEON_DEVOTION },
  patronDeity: 'zeus',
  unlockedMasteryPerks: [],
  unlockedMinorRelics: [...STARTER_MINOR_RELIC_IDS],
  equippedMinorRelics: [],
  minorRelicRanks: {},
  relicLoadouts: DEFAULT_RELIC_LOADOUTS.map((l) => ({ ...l, relicIds: [...l.relicIds] })),
};

function clampDevotion(val: unknown, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function isPantheonDeity(val: unknown): val is PantheonDeityId {
  return val === 'zeus' || val === 'hera' || val === 'poseidon' || val === 'hades';
}

export function loadProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_PROGRESS,
        pantheonDevotion: { ...DEFAULT_PANTHEON_DEVOTION },
        unlockedMasteryPerks: [],
        unlockedMinorRelics: [...STARTER_MINOR_RELIC_IDS],
        equippedMinorRelics: [],
        minorRelicRanks: {},
        relicLoadouts: DEFAULT_RELIC_LOADOUTS.map((l) => ({ ...l, relicIds: [...l.relicIds] })),
      };
    }
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const rawDevotion = parsed.pantheonDevotion as Partial<Record<PantheonDeityId, unknown>> | undefined;
    const rawUnlockedMinor = Array.isArray(parsed.unlockedMinorRelics)
      ? parsed.unlockedMinorRelics.filter((id): id is MinorRelicId => typeof id === 'string' && VALID_MINOR_RELIC_IDS.has(id))
      : [];
    const unlockedMinorRelics = Array.from(new Set<MinorRelicId>([...STARTER_MINOR_RELIC_IDS, ...rawUnlockedMinor]));
    const equippedMinorRelics = Array.isArray(parsed.equippedMinorRelics)
      ? Array.from(
          new Set<MinorRelicId>(
            parsed.equippedMinorRelics.filter(
              (id): id is MinorRelicId =>
                typeof id === 'string' &&
                VALID_MINOR_RELIC_IDS.has(id) &&
                unlockedMinorRelics.includes(id as MinorRelicId)
            )
          )
        ).slice(0, MAX_EQUIPPED_MINOR_RELICS)
      : [];
    const minorRelicRanks: Partial<Record<MinorRelicId, number>> = {};
    if (parsed.minorRelicRanks && typeof parsed.minorRelicRanks === 'object') {
      for (const [key, val] of Object.entries(parsed.minorRelicRanks)) {
        if (VALID_MINOR_RELIC_IDS.has(key) && unlockedMinorRelics.includes(key as MinorRelicId)) {
          const r = Number(val);
          if (Number.isFinite(r)) {
            minorRelicRanks[key as MinorRelicId] = Math.max(1, Math.min(MAX_MINOR_RELIC_RANK, Math.round(r)));
          }
        }
      }
    }
    const rawLoadouts = Array.isArray(parsed.relicLoadouts) ? parsed.relicLoadouts : [];
    const relicLoadouts: RelicLoadoutPreset[] = DEFAULT_RELIC_LOADOUTS.map((fallback, idx) => {
      const candidate = rawLoadouts[idx] as Partial<RelicLoadoutPreset> | undefined;
      const validIds = Array.isArray(candidate?.relicIds)
        ? Array.from(
            new Set<MinorRelicId>(
              candidate.relicIds.filter(
                (id): id is MinorRelicId =>
                  typeof id === 'string' &&
                  VALID_MINOR_RELIC_IDS.has(id) &&
                  unlockedMinorRelics.includes(id as MinorRelicId)
              )
            )
          ).slice(0, MAX_EQUIPPED_MINOR_RELICS)
        : fallback.relicIds.filter((id) => unlockedMinorRelics.includes(id));
      const cleanName =
        typeof candidate?.name === 'string' && candidate.name.trim()
          ? candidate.name.trim().slice(0, 24)
          : fallback.name;
      return {
        id: fallback.id,
        name: cleanName,
        relicIds: validIds,
      };
    }).slice(0, MAX_SAVED_RELIC_LOADOUTS);
    return {
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      ambrosia: typeof parsed.ambrosia === 'number' && Number.isFinite(parsed.ambrosia) ? parsed.ambrosia : DEFAULT_PROGRESS.ambrosia,
      weaponRank: Math.max(0, Math.min(5, Number(parsed.weaponRank) || 0)),
      healthRank: Math.max(0, Math.min(5, Number(parsed.healthRank) || 0)),
      energyRank: Math.max(0, Math.min(5, Number(parsed.energyRank) || 0)),
      unlockedBlessings: Array.isArray(parsed.unlockedBlessings) ? (parsed.unlockedBlessings as BlessingId[]) : [],
      unlockedRelics: Array.isArray(parsed.unlockedRelics) ? (parsed.unlockedRelics as RelicId[]) : [],
      activeOath:
        parsed.activeOath === 'nike' ||
        parsed.activeOath === 'kratos' ||
        parsed.activeOath === 'bia' ||
        parsed.activeOath === 'zelus'
          ? parsed.activeOath
          : 'nike',
      forgeUnlocked: Boolean(parsed.forgeUnlocked),
      styxUnlocked: Boolean(parsed.styxUnlocked),
      totalDefeated: Number(parsed.totalDefeated) || 0,
      muted: Boolean(parsed.muted),
      pantheonDevotion: {
        zeus: clampDevotion(rawDevotion?.zeus, DEFAULT_PANTHEON_DEVOTION.zeus),
        hera: clampDevotion(rawDevotion?.hera, DEFAULT_PANTHEON_DEVOTION.hera),
        poseidon: clampDevotion(rawDevotion?.poseidon, DEFAULT_PANTHEON_DEVOTION.poseidon),
        hades: clampDevotion(rawDevotion?.hades, DEFAULT_PANTHEON_DEVOTION.hades),
      },
      patronDeity: isPantheonDeity(parsed.patronDeity) ? parsed.patronDeity : 'zeus',
      unlockedMasteryPerks: Array.isArray(parsed.unlockedMasteryPerks)
        ? (parsed.unlockedMasteryPerks.filter((id): id is string => typeof id === 'string'))
        : [],
      unlockedMinorRelics,
      equippedMinorRelics,
      minorRelicRanks,
      relicLoadouts,
    };
  } catch {
    return {
      ...DEFAULT_PROGRESS,
      pantheonDevotion: { ...DEFAULT_PANTHEON_DEVOTION },
      unlockedMasteryPerks: [],
      unlockedMinorRelics: [...STARTER_MINOR_RELIC_IDS],
      equippedMinorRelics: [],
      minorRelicRanks: {},
      relicLoadouts: DEFAULT_RELIC_LOADOUTS.map((l) => ({ ...l, relicIds: [...l.relicIds] })),
    };
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function clearProgress(): ProgressState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return {
    ...DEFAULT_PROGRESS,
    pantheonDevotion: { ...DEFAULT_PANTHEON_DEVOTION },
    unlockedMasteryPerks: [],
    unlockedMinorRelics: [...STARTER_MINOR_RELIC_IDS],
    equippedMinorRelics: [],
    minorRelicRanks: {},
    relicLoadouts: DEFAULT_RELIC_LOADOUTS.map((l) => ({ ...l, relicIds: [...l.relicIds] })),
  };
}

export function upgradeCost(rank: number): number {
  return 75 + rank * 75 + rank * rank * 15;
}

export function devotionRank(points: number): number {
  return Math.max(0, Math.min(5, Math.floor(Math.max(0, points) / 20)));
}

export const OFFERING_AMBR_COST = 45;
export const OFFERING_DEVOTION_GAIN = 15;

const CHAPTER_DEITY_AFFINITY: Record<string, PantheonDeityId> = {
  prologue: 'zeus',
  crete: 'zeus',
  othrys: 'hera',
  tartarus: 'hades',
  styx: 'zeus',
  thessaly: 'poseidon',
  arima: 'zeus',
  typhon: 'zeus',
  medusa: 'zeus',
  nemea: 'hera',
  lerna: 'hera',
  cerberus: 'hades',
  minotaur: 'poseidon',
  cyclops: 'poseidon',
  golden_fleece: 'hera',
};

export function applyChapterReward(
  prev: ProgressState,
  chapterId: string,
  reward: ChapterReward
): { next: ProgressState; firstClear: boolean; newBlessings: BlessingId[]; newRelics: RelicId[] } {
  const firstClear = !prev.completedIds.includes(chapterId);
  const completedIds = firstClear ? [...prev.completedIds, chapterId] : prev.completedIds;
  const ambrosiaGain = firstClear ? reward.ambrosia : Math.round(reward.ambrosia * 0.35);

  const newBlessings: BlessingId[] = [];
  const unlockedBlessings = [...prev.unlockedBlessings];
  for (const b of reward.blessings ?? []) {
    if (!unlockedBlessings.includes(b)) {
      unlockedBlessings.push(b);
      newBlessings.push(b);
    }
  }

  const newRelics: RelicId[] = [];
  const unlockedRelics = [...prev.unlockedRelics];
  for (const r of reward.relics ?? []) {
    if (!unlockedRelics.includes(r)) {
      unlockedRelics.push(r);
      newRelics.push(r);
    }
  }

  const patronBonus = firstClear ? 10 : 5;
  const chapterDeity = CHAPTER_DEITY_AFFINITY[chapterId];
  const nextDevotion: Record<PantheonDeityId, number> = {
    ...prev.pantheonDevotion,
  };
  nextDevotion[prev.patronDeity] = clampDevotion(nextDevotion[prev.patronDeity] + patronBonus);
  if (chapterDeity && chapterDeity !== prev.patronDeity) {
    nextDevotion[chapterDeity] = clampDevotion(nextDevotion[chapterDeity] + (firstClear ? 6 : 3));
  } else if (chapterDeity === prev.patronDeity) {
    // Extra resonance when clearing a chapter tied to your sworn patron
    nextDevotion[prev.patronDeity] = clampDevotion(nextDevotion[prev.patronDeity] + 3);
  }

  return {
    firstClear,
    newBlessings,
    newRelics,
    next: {
      ...prev,
      completedIds,
      ambrosia: prev.ambrosia + ambrosiaGain,
      unlockedBlessings,
      unlockedRelics,
      forgeUnlocked: prev.forgeUnlocked || Boolean(reward.unlocksForge),
      styxUnlocked: prev.styxUnlocked || Boolean(reward.unlocksStyx),
      totalDefeated: prev.totalDefeated + 1,
      pantheonDevotion: nextDevotion,
    },
  };
}

export function unlockMasteryPerk(
  prev: ProgressState,
  perk: { id: string; ambrosiaCost: number; devotionCost: number; deityAffinity: PantheonDeityId; requiresPerkId?: string }
): { success: boolean; next: ProgressState; error?: string } {
  if (prev.unlockedMasteryPerks.includes(perk.id)) {
    return { success: false, next: prev, error: 'Perk already unlocked' };
  }
  if (perk.requiresPerkId && !prev.unlockedMasteryPerks.includes(perk.requiresPerkId)) {
    return { success: false, next: prev, error: 'Requires earlier tier perk' };
  }
  if (prev.ambrosia < perk.ambrosiaCost) {
    return { success: false, next: prev, error: 'Insufficient Ambrosia' };
  }

  const affinityPts = prev.pantheonDevotion?.[perk.deityAffinity] ?? 0;
  const patronPts = prev.pantheonDevotion?.[prev.patronDeity] ?? 0;
  const availableDevotion = Math.max(affinityPts, patronPts);
  if (availableDevotion < perk.devotionCost) {
    return { success: false, next: prev, error: `Requires ${perk.devotionCost} Devotion` };
  }

  const nextDevotion = { ...prev.pantheonDevotion };
  if (affinityPts >= perk.devotionCost) {
    nextDevotion[perk.deityAffinity] = Math.max(0, affinityPts - perk.devotionCost);
  } else {
    nextDevotion[prev.patronDeity] = Math.max(0, patronPts - perk.devotionCost);
  }

  return {
    success: true,
    next: {
      ...prev,
      ambrosia: prev.ambrosia - perk.ambrosiaCost,
      pantheonDevotion: nextDevotion,
      unlockedMasteryPerks: [...prev.unlockedMasteryPerks, perk.id],
    },
  };
}

export function refundMasteryPerks(
  prev: ProgressState,
  allPerks: Array<{ id: string; ambrosiaCost: number; devotionCost: number; deityAffinity: PantheonDeityId }>
): ProgressState {
  if (!prev.unlockedMasteryPerks || prev.unlockedMasteryPerks.length === 0) {
    return prev;
  }
  let refundAmbrosia = 0;
  const nextDevotion = { ...prev.pantheonDevotion };

  for (const perkId of prev.unlockedMasteryPerks) {
    const perk = allPerks.find((p) => p.id === perkId);
    if (perk) {
      refundAmbrosia += perk.ambrosiaCost;
      nextDevotion[perk.deityAffinity] = clampDevotion(
        (nextDevotion[perk.deityAffinity] ?? 0) + perk.devotionCost
      );
    }
  }

  return {
    ...prev,
    ambrosia: prev.ambrosia + refundAmbrosia,
    pantheonDevotion: nextDevotion,
    unlockedMasteryPerks: [],
  };
}

export function unlockMinorRelic(
  prev: ProgressState,
  relic: { id: MinorRelicId; ambrosiaCost: number }
): { success: boolean; next: ProgressState } {
  const unlocked = prev.unlockedMinorRelics ?? [...STARTER_MINOR_RELIC_IDS];
  if (unlocked.includes(relic.id) || prev.ambrosia < relic.ambrosiaCost) {
    return { success: false, next: prev };
  }
  return {
    success: true,
    next: {
      ...prev,
      ambrosia: prev.ambrosia - relic.ambrosiaCost,
      unlockedMinorRelics: [...unlocked, relic.id],
      minorRelicRanks: {
        ...(prev.minorRelicRanks ?? {}),
        [relic.id]: 1,
      },
    },
  };
}

export function upgradeMinorRelic(
  prev: ProgressState,
  id: MinorRelicId
): { success: boolean; next: ProgressState } {
  const unlocked = prev.unlockedMinorRelics ?? [...STARTER_MINOR_RELIC_IDS];
  if (!unlocked.includes(id)) return { success: false, next: prev };
  const def = getMinorRelicDef(id);
  if (!def) return { success: false, next: prev };
  const currentRank = getMinorRelicRank(prev, id);
  const cost = getMinorRelicUpgradeCost(def, currentRank);
  if (cost === null || prev.ambrosia < cost) {
    return { success: false, next: prev };
  }
  return {
    success: true,
    next: {
      ...prev,
      ambrosia: prev.ambrosia - cost,
      minorRelicRanks: {
        ...(prev.minorRelicRanks ?? {}),
        [id]: currentRank + 1,
      },
    },
  };
}

export function toggleEquipMinorRelic(prev: ProgressState, id: MinorRelicId): ProgressState {
  const unlocked = prev.unlockedMinorRelics ?? [...STARTER_MINOR_RELIC_IDS];
  const equipped = prev.equippedMinorRelics ?? [];
  if (!unlocked.includes(id)) return prev;
  if (equipped.includes(id)) {
    return {
      ...prev,
      equippedMinorRelics: equipped.filter((rid) => rid !== id),
    };
  }
  if (equipped.length >= MAX_EQUIPPED_MINOR_RELICS) {
    return prev;
  }
  return {
    ...prev,
    equippedMinorRelics: [...equipped, id],
  };
}

export function replaceMinorRelicSlot(
  prev: ProgressState,
  slotIndex: number,
  id: MinorRelicId
): ProgressState {
  const unlocked = prev.unlockedMinorRelics ?? [...STARTER_MINOR_RELIC_IDS];
  if (!unlocked.includes(id)) return prev;
  if (slotIndex < 0 || slotIndex >= MAX_EQUIPPED_MINOR_RELICS) return prev;
  const current = [...(prev.equippedMinorRelics ?? [])].filter((rid) => rid !== id);
  const next = [...current];
  if (slotIndex < next.length) {
    next[slotIndex] = id;
  } else {
    next.push(id);
  }
  return {
    ...prev,
    equippedMinorRelics: Array.from(new Set(next)).slice(0, MAX_EQUIPPED_MINOR_RELICS),
  };
}

export function applyMinorRelicLoadout(
  prev: ProgressState,
  relicIds: MinorRelicId[]
): ProgressState {
  const unlocked = prev.unlockedMinorRelics ?? [...STARTER_MINOR_RELIC_IDS];
  const valid = Array.from(
    new Set(relicIds.filter((id) => VALID_MINOR_RELIC_IDS.has(id) && unlocked.includes(id)))
  ).slice(0, MAX_EQUIPPED_MINOR_RELICS);
  return {
    ...prev,
    equippedMinorRelics: valid,
  };
}

export function saveMinorRelicLoadout(
  prev: ProgressState,
  slotId: string,
  name: string,
  relicIds: MinorRelicId[]
): ProgressState {
  const unlocked = prev.unlockedMinorRelics ?? [...STARTER_MINOR_RELIC_IDS];
  const valid = Array.from(
    new Set(relicIds.filter((id) => VALID_MINOR_RELIC_IDS.has(id) && unlocked.includes(id)))
  ).slice(0, MAX_EQUIPPED_MINOR_RELICS);
  const existing = prev.relicLoadouts ?? DEFAULT_RELIC_LOADOUTS.map((l) => ({ ...l, relicIds: [...l.relicIds] }));
  const cleanName = name.trim().slice(0, 24) || 'Custom Loadout';
  const nextLoadouts = existing.map((preset) =>
    preset.id === slotId ? { ...preset, name: cleanName, relicIds: valid } : preset
  );
  return {
    ...prev,
    relicLoadouts: nextLoadouts,
  };
}


