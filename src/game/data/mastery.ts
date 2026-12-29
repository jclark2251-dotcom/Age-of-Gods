import type { PantheonDeityId } from '../types';

export type MasteryBranchId = 'might' | 'vitality' | 'transcendence';

export interface MasteryPerk {
  id: string;
  name: string;
  branch: MasteryBranchId;
  tier: 1 | 2 | 3;
  deityAffinity: PantheonDeityId;
  ambrosiaCost: number;
  devotionCost: number;
  requiresPerkId?: string;
  effectLabel: string;
  description: string;
  loreSnippet: string;
  iconName: 'sword' | 'target' | 'zap' | 'heart' | 'shield' | 'flame' | 'feather' | 'sparkles' | 'infinity';
}

export interface BranchMetadata {
  id: MasteryBranchId;
  title: string;
  subtitle: string;
  themeColor: string;
  accentColor: string;
  badgeBg: string;
  deityName: string;
  deityId: PantheonDeityId;
  philosophy: string;
}

export const BRANCH_METADATA: Record<MasteryBranchId, BranchMetadata> = {
  might: {
    id: 'might',
    title: 'Titanslayer Might',
    subtitle: 'Critical Multipliers & Offensive Thunder',
    themeColor: '#b45309',
    accentColor: '#f59e0b',
    badgeBg: '#78350f',
    deityName: 'Zeus the Thunderer',
    deityId: 'zeus',
    philosophy: 'Focus Olympian wrath into lethal precision, devastating critical strikes, and relentless pressure.',
  },
  vitality: {
    id: 'vitality',
    title: 'Nemean Vitality',
    subtitle: 'Lifesteal, Health & Elemental Bastion',
    themeColor: '#047857',
    accentColor: '#10b981',
    badgeBg: '#064e3b',
    deityName: 'Queen Hera',
    deityId: 'hera',
    philosophy: 'Withstand titan venom, poison pools, and volcanic miasma while leeching health from heavy combo finishers.',
  },
  transcendence: {
    id: 'transcendence',
    title: 'Stygian Transcendence',
    subtitle: 'Cooldown Surge, Agility & Aether Flow',
    themeColor: '#1d4ed8',
    accentColor: '#38bdf8',
    badgeBg: '#1e3a8a',
    deityName: 'Hades & Poseidon',
    deityId: 'hades',
    philosophy: 'Manipulate the currents of time and the Underworld to accelerate cooldowns, dodge rolls, and divine energy.',
  },
};

export const MASTERY_PERKS: MasteryPerk[] = [
  // Branch: Might (Zeus)
  {
    id: 'keener_blade',
    name: 'Keener Blade',
    branch: 'might',
    tier: 1,
    deityAffinity: 'zeus',
    ambrosiaCost: 65,
    devotionCost: 20,
    effectLabel: '+15% Crit Chance & +20% Knockback',
    description: 'Imbues weapon strikes with crackling storm energy, giving every light strike a 15% critical chance and pushing foes further back on combo finishers.',
    loreSnippet: 'Forged in the sky-fires of Mount Othrys, the edges of heaven cut through bronze and titan bone alike.',
    iconName: 'sword',
  },
  {
    id: 'olympian_executioner',
    name: 'Olympian Executioner',
    branch: 'might',
    tier: 2,
    deityAffinity: 'zeus',
    ambrosiaCost: 135,
    devotionCost: 40,
    requiresPerkId: 'keener_blade',
    effectLabel: 'Crit Multiplier Boosted to 2.25x',
    description: 'Elevates critical strike devastation from the standard 1.5x up to 2.25x damage, triggering amplified golden shockwave ripples.',
    loreSnippet: 'When the Thunderer strikes, the earth does not merely tremble—it sunders beneath divine condemnation.',
    iconName: 'target',
  },
  {
    id: 'aether_smite',
    name: 'Aether Smite',
    branch: 'might',
    tier: 3,
    deityAffinity: 'zeus',
    ambrosiaCost: 240,
    devotionCost: 65,
    requiresPerkId: 'olympian_executioner',
    effectLabel: '+25% Damage when Energy is >= 60%',
    description: 'When your Divine Energy is saturated at 60% or above, all strikes and god powers unleash +25% bonus divine lightning damage.',
    loreSnippet: 'In the fullness of Olympus, every heartbeat carries the destructive radiance of a thunderbolt.',
    iconName: 'zap',
  },

  // Branch: Vitality (Hera)
  {
    id: 'ambrosial_vigor',
    name: 'Ambrosial Vigor',
    branch: 'vitality',
    tier: 1,
    deityAffinity: 'hera',
    ambrosiaCost: 65,
    devotionCost: 20,
    effectLabel: '+35 Max HP & +25% Flask Healing',
    description: 'Infuses mortal veins with golden ichor, permanently granting +35 Max HP across all heroes and boosting healing flask restoration by 25%.',
    loreSnippet: 'The breath of Queen Hera preserved the golden infants of Olympus from mortal frailty.',
    iconName: 'heart',
  },
  {
    id: 'elemental_bastion',
    name: 'Elemental Bastion',
    branch: 'vitality',
    tier: 2,
    deityAffinity: 'hera',
    ambrosiaCost: 135,
    devotionCost: 40,
    requiresPerkId: 'ambrosial_vigor',
    effectLabel: '40% Elemental & Hazard Resistance',
    description: 'Hardens heroic fortitude against environmental hazards, reducing all damage taken from poison puddles, Hydra venom, volcanic fire, and Gorgon gaze by 40%.',
    loreSnippet: 'The golden mantle of Olympus turns aside the most virulent venom of Echidna and the primordial earth.',
    iconName: 'shield',
  },
  {
    id: 'vampiric_grace',
    name: 'Vampiric Grace',
    branch: 'vitality',
    tier: 3,
    deityAffinity: 'hera',
    ambrosiaCost: 240,
    devotionCost: 65,
    requiresPerkId: 'elemental_bastion',
    effectLabel: '10% Lifesteal on Heavy Combos & Crits',
    description: 'Siphon the vital essence of monsters and Titans: executing heavy 3rd-hit combo finishers or landing critical strikes leeches 10% of damage dealt as instant Health.',
    loreSnippet: 'Even in Tartarus, vital energy cannot be truly destroyed—it only bends to the will of the victor.',
    iconName: 'flame',
  },

  // Branch: Transcendence (Hades & Poseidon)
  {
    id: 'swift_cadence',
    name: 'Swift Cadence',
    branch: 'transcendence',
    tier: 1,
    deityAffinity: 'poseidon',
    ambrosiaCost: 65,
    devotionCost: 20,
    effectLabel: '+15% Move Speed & 30% Faster Dodge',
    description: 'Glides across the courtyard with tidal grace. Hero movement speed increases by 15%, and dodge roll recovery latency drops by 30%.',
    loreSnippet: 'Like whitecaps rushing over Aegean shoals, the hero maneuvers beyond the slow grasp of lumbering beasts.',
    iconName: 'feather',
  },
  {
    id: 'aether_dynamo',
    name: 'Aether Dynamo',
    branch: 'transcendence',
    tier: 2,
    deityAffinity: 'hades',
    ambrosiaCost: 135,
    devotionCost: 40,
    requiresPerkId: 'swift_cadence',
    effectLabel: '+25% Ability Cooldown Recovery',
    description: 'Chthonic currents quicken divine power channels, causing all signature abilities and ally assists to recharge 25% faster.',
    loreSnippet: 'The currents of the River Styx never halt, endlessly replenishing the deep wells of Olympian retribution.',
    iconName: 'sparkles',
  },
  {
    id: 'divine_inversion',
    name: 'Divine Inversion',
    branch: 'transcendence',
    tier: 3,
    deityAffinity: 'hades',
    ambrosiaCost: 240,
    devotionCost: 65,
    requiresPerkId: 'aether_dynamo',
    effectLabel: '-20% Energy Cost & +12 Energy on Dodge',
    description: 'Reduces the Divine Energy cost of all powers by 20%, and successfully dodging through an enemy attack surge immediately recovers +12 Energy.',
    loreSnippet: 'Turn the momentum of Titans against their own bodies; let their violent wrath fuel your ascendance.',
    iconName: 'infinity',
  },
];

export function getMasteryPerk(id: string): MasteryPerk | undefined {
  return MASTERY_PERKS.find((p) => p.id === id);
}

export function getEffectiveDevotion(
  devotion: Record<PantheonDeityId, number>,
  deityAffinity: PantheonDeityId,
  patronDeity: PantheonDeityId
): number {
  const direct = devotion?.[deityAffinity] ?? 0;
  const patron = devotion?.[patronDeity] ?? 0;
  // Player can draw upon either the affinity deity or their sworn patron deity
  return Math.max(direct, patron);
}
