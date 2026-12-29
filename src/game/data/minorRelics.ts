import type { MinorRelicId, ProgressState, RelicLoadoutPreset } from '../types';

export type MinorRelicCategory = 'offense' | 'defense' | 'mobility' | 'utility';

export interface MinorRelicStatValues {
  attackMult?: number;
  maxHpBonus?: number;
  healRatioBonus?: number; // added onto base 0.22 amphora heal ratio
  speedMult?: number;
  staminaRegenMult?: number;
  dmgTakenMult?: number;
  knockbackMult?: number;
  cdMult?: number;
  energyGainMult?: number;
  ambrosiaDropMult?: number;
  amphoraAmbrosiaBonus?: number; // added onto base 8 amphora ambrosia
  killEnergyBonus?: number;
  finisherMult?: number;
  amphoraStaminaBonus?: number; // added onto base 12 amphora stamina
  critChanceBonus?: number;
  critDamageMult?: number;
}

export interface MinorRelicDef {
  id: MinorRelicId;
  name: string;
  origin: string;
  category: MinorRelicCategory;
  buffLabel: string;
  rankLabels: [string, string, string];
  statComparison: Array<{
    label: string;
    values: [string, string, string];
  }>;
  description: string;
  lore: string;
  synergyNote: string;
  idealBossChapterIds: string[];
  ambrosiaCost: number;
  upgradeCosts: [number, number, number]; // cost to reach [Rank I, Rank II, Rank III]
  starter?: boolean;
  accent: string;
  ranks: [MinorRelicStatValues, MinorRelicStatValues, MinorRelicStatValues];
}

export interface BossLoadoutRecommendation {
  id: string;
  name: string;
  focus: string;
  summary: string;
  relicIds: [MinorRelicId, MinorRelicId];
  targetBosses: Array<{ chapterId: string; label: string }>;
  accent: string;
}

export const MAX_EQUIPPED_MINOR_RELICS = 2;
export const MAX_MINOR_RELIC_RANK = 3;
export const MAX_SAVED_RELIC_LOADOUTS = 3;

export const DEFAULT_RELIC_LOADOUTS: RelicLoadoutPreset[] = [
  {
    id: 'slot_1',
    name: 'Balanced',
    relicIds: ['laurel_charm', 'olive_vial'],
  },
  {
    id: 'slot_2',
    name: 'Boss Slayer',
    relicIds: [],
  },
  {
    id: 'slot_3',
    name: 'Survivor',
    relicIds: [],
  },
];

export const MINOR_RELICS: MinorRelicDef[] = [
  {
    id: 'laurel_charm',
    name: 'Delphic Laurel',
    origin: 'Apollo’s Sanctuary',
    category: 'offense',
    buffLabel: '+10% Attack Power',
    rankLabels: ['+10% Attack Power', '+16% Attack Power', '+24% Attack Power'],
    statComparison: [
      { label: 'Weapon Damage', values: ['+10%', '+16%', '+24%'] },
    ],
    description: 'A pressed bay wreath that sharpens every weapon strike across all chapters.',
    lore: 'Twined from sacred bay leaves burned beside the Castalian spring, this wreath steadies a hero’s wrist against immortal armor.',
    synergyNote: 'Pairs cleanly with Scale of Nemesis or Cyclops Ember for burst windows against Typhon and Cronus.',
    idealBossChapterIds: ['typhon', 'thessaly', 'nemea'],
    ambrosiaCost: 0,
    upgradeCosts: [0, 110, 220],
    starter: true,
    accent: '#b45309',
    ranks: [
      { attackMult: 1.1 },
      { attackMult: 1.16 },
      { attackMult: 1.24 },
    ],
  },
  {
    id: 'olive_vial',
    name: 'Sacred Olive Vial',
    origin: 'Athena’s Grove',
    category: 'defense',
    buffLabel: '+20 Max HP · Stronger Heals',
    rankLabels: [
      '+20 Max HP · 22% Jar Heals',
      '+35 Max HP · 26% Jar Heals',
      '+55 Max HP · 31% Jar Heals',
    ],
    statComparison: [
      { label: 'Maximum Health', values: ['+20 HP', '+35 HP', '+55 HP'] },
      { label: 'Amphora Heal', values: ['22%', '26%', '31%'] },
    ],
    description: 'Raises maximum health and boosts healing orbs released from smashed amphorae.',
    lore: 'Cold-pressed from the ancient olive rooted on the Acropolis rock, one drop restores vigor when venom or fire wears a champion down.',
    synergyNote: 'Strong safety net for attrition fights like Campe, the Lernaean Hydra, and Echidna.',
    idealBossChapterIds: ['tartarus', 'lerna', 'arima'],
    ambrosiaCost: 0,
    upgradeCosts: [0, 110, 220],
    starter: true,
    accent: '#15803d',
    ranks: [
      { maxHpBonus: 20, healRatioBonus: 0.04 },
      { maxHpBonus: 35, healRatioBonus: 0.08 },
      { maxHpBonus: 55, healRatioBonus: 0.13 },
    ],
  },
  {
    id: 'hermes_anklet',
    name: 'Hermes’ Anklet',
    origin: 'Mount Cyllene',
    category: 'mobility',
    buffLabel: '+12% Speed · +15% Stamina Regen',
    rankLabels: [
      '+12% Speed · +15% Stamina Regen',
      '+17% Speed · +25% Stamina Regen',
      '+22% Speed · +35% Stamina Regen',
    ],
    statComparison: [
      { label: 'Move Speed', values: ['+12%', '+17%', '+22%'] },
      { label: 'Stamina Regen', values: ['+15%', '+25%', '+35%'] },
    ],
    description: 'Lightens your footing and recovers endurance faster between combos and dodges.',
    lore: 'A feathered bronze clasp cast by the messenger god so mortal feet can outpace sweeping claws, stone gaze beams, and labyrinth rushes.',
    synergyNote: 'Ideal for dodging rapid charges from the Minotaur, Polyphemus, and Cerberus.',
    idealBossChapterIds: ['minotaur', 'medusa', 'othrys'],
    ambrosiaCost: 90,
    upgradeCosts: [0, 130, 250],
    accent: '#0284c7',
    ranks: [
      { speedMult: 1.12, staminaRegenMult: 1.15 },
      { speedMult: 1.17, staminaRegenMult: 1.25 },
      { speedMult: 1.22, staminaRegenMult: 1.35 },
    ],
  },
  {
    id: 'bronze_buckler',
    name: 'Curete Buckler',
    origin: 'Mount Ida',
    category: 'defense',
    buffLabel: '-10% Damage Taken · +15% Knockback',
    rankLabels: [
      '-10% Damage Taken · +15% Knockback',
      '-15% Damage Taken · +25% Knockback',
      '-20% Damage Taken · +35% Knockback',
    ],
    statComparison: [
      { label: 'Damage Taken', values: ['-10%', '-15%', '-20%'] },
      { label: 'Knockback Force', values: ['+15%', '+25%', '+35%'] },
    ],
    description: 'Tempered bronze plating absorbs heavy blows and sends nearby foes skidding back.',
    lore: 'Hammered from the thunderous shields danced outside young Zeus’s cave, its rim turns aside claws and buys space when surrounded.',
    synergyNote: 'Combines with Sacred Olive Vial to withstand aggressive brawlers like Cerberus and the Nemean Lion.',
    idealBossChapterIds: ['cerberus', 'nemea', 'thessaly'],
    ambrosiaCost: 115,
    upgradeCosts: [0, 145, 280],
    accent: '#9c3f26',
    ranks: [
      { dmgTakenMult: 0.9, knockbackMult: 1.15 },
      { dmgTakenMult: 0.85, knockbackMult: 1.25 },
      { dmgTakenMult: 0.8, knockbackMult: 1.35 },
    ],
  },
  {
    id: 'delphi_compass',
    name: 'Oracle’s Pendulum',
    origin: 'Delphi Shrine',
    category: 'utility',
    buffLabel: '-12% Cooldowns · +10% Energy Gain',
    rankLabels: [
      '-12% Cooldowns · +10% Energy Gain',
      '-18% Cooldowns · +18% Energy Gain',
      '-24% Cooldowns · +26% Energy Gain',
    ],
    statComparison: [
      { label: 'Ability Cooldowns', values: ['-12%', '-18%', '-24%'] },
      { label: 'Energy Gain', values: ['+10%', '+18%', '+26%'] },
    ],
    description: 'Attunes your hero to the Ability Wheel so signature powers recharge noticeably quicker.',
    lore: 'A bronze plumb line suspended over the chasm at Delphi, humming a fraction of a second before a storm breaks.',
    synergyNote: 'Excels in multi-target boss phases where frequent stuns, waves, and shields control the arena.',
    idealBossChapterIds: ['lerna', 'cerberus', 'typhon'],
    ambrosiaCost: 135,
    upgradeCosts: [0, 160, 300],
    accent: '#6b21a8',
    ranks: [
      { cdMult: 0.88, energyGainMult: 1.1 },
      { cdMult: 0.82, energyGainMult: 1.18 },
      { cdMult: 0.76, energyGainMult: 1.26 },
    ],
  },
  {
    id: 'styx_coin',
    name: 'Charon’s Obol',
    origin: 'River Styx',
    category: 'utility',
    buffLabel: '+25% Ambrosia · +5 Energy on Kill',
    rankLabels: [
      '+25% Ambrosia · +5 Energy on Kill',
      '+40% Ambrosia · +8 Energy on Kill',
      '+60% Ambrosia · +12 Energy on Kill',
    ],
    statComparison: [
      { label: 'Ambrosia Drops', values: ['+25%', '+40%', '+60%'] },
      { label: 'Jar Ambrosia', values: ['7', '9', '11'] },
      { label: 'Energy on Kill', values: ['+5', '+8', '+12'] },
    ],
    description: 'Draws extra Ambrosia from fallen foes and jars while feeding your wheel on kills.',
    lore: 'Tarnished silver minted for the ferryman’s palm, it pulls golden tribute from every defeated shade and shattered vessel.',
    synergyNote: 'Best for replaying chapters to farm Ambrosia faster and fuel Forge and Relic upgrades.',
    idealBossChapterIds: ['crete', 'arima', 'cyclops'],
    ambrosiaCost: 150,
    upgradeCosts: [0, 150, 290],
    accent: '#ca8a04',
    ranks: [
      { ambrosiaDropMult: 1.25, amphoraAmbrosiaBonus: 2, killEnergyBonus: 5 },
      { ambrosiaDropMult: 1.4, amphoraAmbrosiaBonus: 4, killEnergyBonus: 8 },
      { ambrosiaDropMult: 1.6, amphoraAmbrosiaBonus: 6, killEnergyBonus: 12 },
    ],
  },
  {
    id: 'forge_cinder',
    name: 'Cyclops Ember',
    origin: 'Tartarus Forge',
    category: 'offense',
    buffLabel: '+15% Finisher · +6 Amphora Stamina',
    rankLabels: [
      '+15% Finisher · +6 Jar Stamina',
      '+24% Finisher · +10 Jar Stamina',
      '+34% Finisher · +14 Jar Stamina',
    ],
    statComparison: [
      { label: '3rd Combo Finisher', values: ['+15%', '+24%', '+34%'] },
      { label: 'Amphora Stamina', values: ['+6 (18)', '+10 (22)', '+14 (26)'] },
    ],
    description: 'Superheats your third combo hit and restores extra stamina when smashing jars.',
    lore: 'A cooling coal lifted from Brontes’ anvil before the Thunderbolt was quenched; it flares white on every decisive follow-through.',
    synergyNote: 'Shines against armored foes like the Nemean Lion where the 3rd combo hit breaks guard.',
    idealBossChapterIds: ['nemea', 'golden_fleece', 'thessaly'],
    ambrosiaCost: 170,
    upgradeCosts: [0, 170, 320],
    accent: '#c2410c',
    ranks: [
      { finisherMult: 1.15, amphoraStaminaBonus: 6 },
      { finisherMult: 1.24, amphoraStaminaBonus: 10 },
      { finisherMult: 1.34, amphoraStaminaBonus: 14 },
    ],
  },
  {
    id: 'nemesis_scale',
    name: 'Scale of Nemesis',
    origin: 'Rhamnous Temple',
    category: 'offense',
    buffLabel: '+10% Crit Chance · +25% Crit Damage',
    rankLabels: [
      '+10% Crit Chance · +25% Crit Damage',
      '+15% Crit Chance · +40% Crit Damage',
      '+20% Crit Chance · +55% Crit Damage',
    ],
    statComparison: [
      { label: 'Crit Chance', values: ['+10%', '+15%', '+20%'] },
      { label: 'Crit Multiplier', values: ['+25%', '+40%', '+55%'] },
    ],
    description: 'Turns well-timed strikes into decisive critical blows against monsters and bosses.',
    lore: 'Balanced from dark obsidian by the goddess of retribution, tipping every stunned opening into a devastating verdict.',
    synergyNote: 'Multiplies stunned punish windows dramatically alongside Delphic Laurel or Cyclops Ember.',
    idealBossChapterIds: ['golden_fleece', 'typhon', 'medusa'],
    ambrosiaCost: 200,
    upgradeCosts: [0, 190, 360],
    accent: '#7f1d1d',
    ranks: [
      { critChanceBonus: 0.1, critDamageMult: 1.25 },
      { critChanceBonus: 0.15, critDamageMult: 1.4 },
      { critChanceBonus: 0.2, critDamageMult: 1.55 },
    ],
  },
];

export const BOSS_LOADOUT_RECOMMENDATIONS: BossLoadoutRecommendation[] = [
  {
    id: 'titan_breaker',
    name: 'Titan Breaker',
    focus: 'Boss Burst',
    summary: 'Maximizes raw weapon strikes and stun critical hits to burn down multi-phase boss bars.',
    relicIds: ['laurel_charm', 'nemesis_scale'],
    targetBosses: [
      { chapterId: 'typhon', label: 'Typhon' },
      { chapterId: 'golden_fleece', label: 'Colchian Dragon' },
      { chapterId: 'thessaly', label: 'Cronus' },
    ],
    accent: '#9c3f26',
  },
  {
    id: 'iron_ward',
    name: 'Aegis Ward',
    focus: 'Survivability',
    summary: 'Stacks health, stronger jar heals, damage reduction, and knockback for punishing arenas.',
    relicIds: ['olive_vial', 'bronze_buckler'],
    targetBosses: [
      { chapterId: 'cerberus', label: 'Cerberus' },
      { chapterId: 'tartarus', label: 'Campe' },
      { chapterId: 'nemea', label: 'Nemean Lion' },
    ],
    accent: '#15803d',
  },
  {
    id: 'storm_weaver',
    name: 'Storm Weaver',
    focus: 'Ability & Tempo',
    summary: 'Pairs swift footing and stamina recovery with faster Ability Wheel cooldowns and energy.',
    relicIds: ['hermes_anklet', 'delphi_compass'],
    targetBosses: [
      { chapterId: 'medusa', label: 'Medusa' },
      { chapterId: 'lerna', label: 'Lernaean Hydra' },
      { chapterId: 'minotaur', label: 'The Minotaur' },
    ],
    accent: '#6b21a8',
  },
  {
    id: 'ambrosia_run',
    name: 'Ambrosia Harvest',
    focus: 'Resource Farming',
    summary: 'Speeds up chapter clears and boosts Ambrosia drops from kills and jars to fund upgrades.',
    relicIds: ['styx_coin', 'forge_cinder'],
    targetBosses: [
      { chapterId: 'arima', label: 'Echidna' },
      { chapterId: 'cyclops', label: 'Polyphemus' },
      { chapterId: 'crete', label: 'Titan Scout' },
    ],
    accent: '#b45309',
  },
];

export const STARTER_MINOR_RELIC_IDS: MinorRelicId[] = MINOR_RELICS
  .filter((r) => r.starter)
  .map((r) => r.id);

export const VALID_MINOR_RELIC_IDS = new Set<string>(MINOR_RELICS.map((r) => r.id));

export function getMinorRelicDef(id: MinorRelicId): MinorRelicDef | undefined {
  return MINOR_RELICS.find((r) => r.id === id);
}

export function getMinorRelicRank(progress: ProgressState, id: MinorRelicId): number {
  const raw = progress.minorRelicRanks?.[id];
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(1, Math.min(MAX_MINOR_RELIC_RANK, Math.round(raw)));
  }
  return 1;
}

export function getMinorRelicStats(id: MinorRelicId, rank: number): MinorRelicStatValues {
  const def = getMinorRelicDef(id);
  if (!def) return {};
  const idx = Math.max(0, Math.min(MAX_MINOR_RELIC_RANK - 1, rank - 1));
  return def.ranks[idx];
}

export function getMinorRelicUpgradeCost(def: MinorRelicDef, currentRank: number): number | null {
  if (currentRank >= MAX_MINOR_RELIC_RANK) return null;
  return def.upgradeCosts[currentRank] ?? null;
}

export function formatRomanRank(rank: number): string {
  if (rank === 1) return 'I';
  if (rank === 2) return 'II';
  return 'III';
}

export function summarizeEquippedMinorRelics(
  equippedIds: MinorRelicId[],
  progress: ProgressState
): string[] {
  let attackPct = 0;
  let hpBonus = 0;
  let speedPct = 0;
  let staminaRegenPct = 0;
  let dmgReducePct = 0;
  let knockbackPct = 0;
  let cdReducePct = 0;
  let energyGainPct = 0;
  let ambrosiaPct = 0;
  let killEnergy = 0;
  let finisherPct = 0;
  let jarStamina = 0;
  let critChancePct = 0;
  let critDmgPct = 0;

  for (const id of equippedIds) {
    const s = getMinorRelicStats(id, getMinorRelicRank(progress, id));
    if (s.attackMult) attackPct += Math.round((s.attackMult - 1) * 100);
    if (s.maxHpBonus) hpBonus += s.maxHpBonus;
    if (s.speedMult) speedPct += Math.round((s.speedMult - 1) * 100);
    if (s.staminaRegenMult) staminaRegenPct += Math.round((s.staminaRegenMult - 1) * 100);
    if (s.dmgTakenMult) dmgReducePct += Math.round((1 - s.dmgTakenMult) * 100);
    if (s.knockbackMult) knockbackPct += Math.round((s.knockbackMult - 1) * 100);
    if (s.cdMult) cdReducePct += Math.round((1 - s.cdMult) * 100);
    if (s.energyGainMult) energyGainPct += Math.round((s.energyGainMult - 1) * 100);
    if (s.ambrosiaDropMult) ambrosiaPct += Math.round((s.ambrosiaDropMult - 1) * 100);
    if (s.killEnergyBonus) killEnergy += s.killEnergyBonus;
    if (s.finisherMult) finisherPct += Math.round((s.finisherMult - 1) * 100);
    if (s.amphoraStaminaBonus) jarStamina += s.amphoraStaminaBonus;
    if (s.critChanceBonus) critChancePct += Math.round(s.critChanceBonus * 100);
    if (s.critDamageMult) critDmgPct += Math.round((s.critDamageMult - 1) * 100);
  }

  const lines: string[] = [];
  if (attackPct > 0) lines.push(`+${attackPct}% Attack`);
  if (hpBonus > 0) lines.push(`+${hpBonus} Max HP`);
  if (speedPct > 0) lines.push(`+${speedPct}% Speed`);
  if (staminaRegenPct > 0) lines.push(`+${staminaRegenPct}% Stamina Regen`);
  if (dmgReducePct > 0) lines.push(`-${dmgReducePct}% Damage Taken`);
  if (knockbackPct > 0) lines.push(`+${knockbackPct}% Knockback`);
  if (cdReducePct > 0) lines.push(`-${cdReducePct}% Cooldowns`);
  if (energyGainPct > 0) lines.push(`+${energyGainPct}% Energy Gain`);
  if (ambrosiaPct > 0) lines.push(`+${ambrosiaPct}% Ambrosia`);
  if (killEnergy > 0) lines.push(`+${killEnergy} Kill Energy`);
  if (finisherPct > 0) lines.push(`+${finisherPct}% Finisher`);
  if (jarStamina > 0) lines.push(`+${jarStamina} Jar Stamina`);
  if (critChancePct > 0) lines.push(`+${critChancePct}% Crit Chance`);
  if (critDmgPct > 0) lines.push(`+${critDmgPct}% Crit Damage`);
  return lines;
}
