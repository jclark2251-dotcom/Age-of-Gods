import type { BlessingId, CharacterSpriteId, RelicId, StyxOathId } from '../types';

export interface StyxOathDef {
  id: StyxOathId;
  deity: string;
  label: string;
  effect: string;
  shortDesc: string;
  accent: string;
}

export const STYX_OATHS: StyxOathDef[] = [
  {
    id: 'nike',
    deity: 'Nike',
    label: 'Oath of Victory',
    effect: '+25% Energy Gain',
    shortDesc: 'Landing hits charges your Ability Wheel noticeably faster.',
    accent: '#facc15',
  },
  {
    id: 'kratos',
    deity: 'Kratos',
    label: 'Oath of Strength',
    effect: '+20% Attack Power',
    shortDesc: 'Every combo blow and special strike hits harder.',
    accent: '#f97316',
  },
  {
    id: 'bia',
    deity: 'Bia',
    label: 'Oath of Force',
    effect: '+35% Knockback & Stun',
    shortDesc: 'Special attacks push enemies farther back and extend staggers.',
    accent: '#38bdf8',
  },
  {
    id: 'zelus',
    deity: 'Zelus',
    label: 'Oath of Zeal',
    effect: '+16% Move & Faster Dodge',
    shortDesc: 'Swifter footwork and shorter dodge recovery across arenas.',
    accent: '#a78bfa',
  },
];

export interface BlessingDef {
  id: BlessingId;
  god: string;
  sprite: CharacterSpriteId;
  label: string;
  effect: string;
  description: string;
}

export const BLESSINGS: BlessingDef[] = [
  {
    id: 'poseidon',
    god: 'Poseidon',
    sprite: 'poseidon',
    label: 'Tidal Force',
    effect: 'Stronger knockback on finishers',
    description: 'Third combo hits send foes skidding backward with sea spray.',
  },
  {
    id: 'hades',
    god: 'Hades',
    sprite: 'hades',
    label: 'Helm of Shadows',
    effect: 'Brief invisibility after dodge',
    description: 'After dodging, enemies briefly lose sight of your hero.',
  },
  {
    id: 'hera',
    god: 'Hera',
    sprite: 'hera',
    label: 'Royal Aegis',
    effect: 'Protective start-of-battle shield',
    description: 'Absorbs the first hit in every chapter. Her pride still lingers over Hercules.',
  },
  {
    id: 'demeter',
    god: 'Demeter',
    sprite: 'demeter',
    label: 'Golden Harvest',
    effect: '+1 Healing Flask per battle',
    description: 'Grants an extra flask of restorative draught in every arena.',
  },
  {
    id: 'athena',
    god: 'Athena',
    sprite: 'perseus',
    label: 'Keen Strategy',
    effect: 'Stronger counters & reflections',
    description: 'Striking stunned foes or reflecting Medusa’s gaze deals +35% bonus damage.',
  },
  {
    id: 'apollo',
    god: 'Apollo',
    sprite: 'odysseus',
    label: 'Solar Precision',
    effect: 'Faster wheel cooldowns',
    description: 'Reduces Ability Wheel cooldowns by 18% for all heroes.',
  },
];

export interface RelicDef {
  id: RelicId;
  label: string;
  era: string;
  effect: string;
}

export const RELICS: RelicDef[] = [
  { id: 'thunderbolt', label: 'Master Thunderbolt', era: 'Zeus · Tartarus', effect: 'Forged by the Cyclopes to unleash crackling storm strikes.' },
  { id: 'mirrored_shield', label: 'Mirrored Shield', era: 'Perseus · Gorgon Lair', effect: 'Reflects Medusa’s stone gaze back to shatter her guard.' },
  { id: 'lion_cloak', label: 'Nemean Lion Cloak', era: 'Hercules · Nemea', effect: 'Reduces all incoming damage by 18% across heroes.' },
  { id: 'hydra_arrows', label: 'Hydra-Poisoned Arrows', era: 'Hercules · Lerna', effect: 'Adds lingering venom damage to special strikes.' },
  { id: 'ariadne_thread', label: 'Ariadne’s Thread', era: 'Theseus · Labyrinth', effect: 'Grants longer dodge reach through tight hazards.' },
  { id: 'trojan_decoy', label: 'Trojan Cunning', era: 'Odysseus · Cyclops Cave', effect: 'Drops a wooden decoy that lures and stuns towering foes.' },
  { id: 'golden_fleece', label: 'Golden Fleece', era: 'Jason · Colchis', effect: 'Restores small health whenever a boss phase breaks.' },
];
