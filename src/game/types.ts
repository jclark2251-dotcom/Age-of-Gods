export type GameScreen = 'TITLE' | 'MAP' | 'OLYMPUS' | 'PANTHEON' | 'DIALOGUE' | 'COMBAT' | 'CODEX';

export type PantheonDeityId = 'zeus' | 'hera' | 'poseidon' | 'hades';

export type ActId = 'zeus' | 'perseus' | 'hercules' | 'theseus' | 'odysseus' | 'jason';

export type HeroPresetId =
  | 'young_zeus'
  | 'storm_zeus'
  | 'king_zeus'
  | 'perseus'
  | 'hercules'
  | 'theseus'
  | 'odysseus'
  | 'jason';

export type CharacterSpriteId =
  | HeroPresetId
  | 'gaia'
  | 'uranus'
  | 'cronus'
  | 'rhea'
  | 'atlas'
  | 'poseidon'
  | 'hades'
  | 'hera'
  | 'hestia'
  | 'demeter'
  | 'metis'
  | 'cyclops_smith'
  | 'hundred_hander'
  | 'amalthea'
  | 'curete'
  | 'styx'
  | 'prometheus'
  | 'aegipan'
  | 'fate'
  | 'titan_scout'
  | 'campe'
  | 'echidna'
  | 'typhon'
  | 'delphyne'
  | 'medusa'
  | 'nemean_lion'
  | 'hydra'
  | 'cerberus'
  | 'minotaur'
  | 'polyphemus'
  | 'colchian_dragon'
  | 'guard'
  | 'hatchling'
  | 'shade';

export type BlessingId = 'poseidon' | 'hades' | 'hera' | 'demeter' | 'athena' | 'apollo';

export type RelicId =
  | 'thunderbolt'
  | 'mirrored_shield'
  | 'lion_cloak'
  | 'hydra_arrows'
  | 'ariadne_thread'
  | 'trojan_decoy'
  | 'golden_fleece';

export type MinorRelicId =
  | 'laurel_charm'
  | 'olive_vial'
  | 'hermes_anklet'
  | 'bronze_buckler'
  | 'delphi_compass'
  | 'styx_coin'
  | 'forge_cinder'
  | 'nemesis_scale';

export type StyxOathId = 'nike' | 'kratos' | 'bia' | 'zelus';

export type ArenaThemeId =
  | 'crete'
  | 'othrys'
  | 'tartarus'
  | 'styx'
  | 'thessaly'
  | 'arima'
  | 'casius'
  | 'gorgon'
  | 'nemea'
  | 'lerna'
  | 'underworld'
  | 'labyrinth'
  | 'cyclops_cave'
  | 'colchis';

export type ChapterObjective = 'cutscene' | 'defeat' | 'survive' | 'phases';

export type StoryObjectiveKind =
  | 'prop_break'
  | 'cast_ability'
  | 'heavy_finish'
  | 'reflect_gaze'
  | 'wall_stun'
  | 'blind_foe';

export type StoryPropKind = 'shield' | 'chain' | 'egg' | 'brazier' | 'standard' | 'sigil';

export interface StoryObjectiveDef {
  kind: StoryObjectiveKind;
  title: string;
  shortHint: string;
  target: number;
  rewardAmbrosia: number;
  propKind?: StoryPropKind;
  propLabel?: string;
}

export interface CombatObjectiveStatus {
  title: string;
  shortHint: string;
  progress: number;
  target: number;
  completed: boolean;
  rewardAmbrosia: number;
}

export type InterludeBoonKind = 'heal' | 'energy' | 'ambrosia' | 'shield';

export interface InterludeBoon {
  kind: InterludeBoonKind;
  value: number;
  summary: string;
}

export interface DialogueBranchOption {
  id: string;
  label: string;
  speaker: string;
  title?: string;
  sprite: CharacterSpriteId;
  bgTone?: string;
  promptHint: string;
  boon?: InterludeBoon;
  lines: DialogueLine[];
}

export interface DialogueLine {
  speaker: string;
  title?: string;
  sprite: CharacterSpriteId;
  text: string;
  source?: string;
  bgTone?: string;
  branchPrompt?: string;
  branches?: DialogueBranchOption[];
}

export interface AbilityDef {
  id: string;
  slotKey: '1' | '2' | '3' | '4';
  label: string;
  shortDesc: string;
  energyCost: number;
  cooldown: number;
  isFlask?: boolean;
  kind: 'signature' | 'ally' | 'oath' | 'flask';
}

export interface EnemySpawn {
  sprite: CharacterSpriteId;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  role: 'scout' | 'caster' | 'charger' | 'swarm';
}

export interface StageWaveDef {
  banner: string;
  chronicle: string;
  enemies: EnemySpawn[];
  interludeTitle?: string;
  interlude?: DialogueLine[];
  refreshAmphorae?: boolean;
}

export interface BossDef {
  sprite: CharacterSpriteId;
  name: string;
  title: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  immortal: boolean; // Never "killed" — bound or banished per Act 1 bible
  mechanic:
    | 'scout_charge'
    | 'cronus_survive'
    | 'campe_venom'
    | 'cronus_war'
    | 'echidna_brood'
    | 'typhon_phases'
    | 'medusa_gaze'
    | 'lion_armor'
    | 'hydra_heads'
    | 'cerberus_triple'
    | 'minotaur_maze'
    | 'cyclops_decoy'
    | 'dragon_fire';
}

export interface ObstacleDef {
  x: number; // Normalized 0..1 of arena width
  y: number; // Normalized 0..1 of arena height
  r: number; // Pixel radius in 960x560 logical arena
  kind: 'pillar' | 'boulder' | 'pool' | 'cliff';
}

export interface ChapterReward {
  ambrosia: number;
  blessings?: BlessingId[];
  relics?: RelicId[];
  unlocksForge?: boolean;
  unlocksStyx?: boolean;
}

export interface ChapterDef {
  id: string;
  order: number;
  act: ActId;
  actLabel: string;
  location: string;
  title: string;
  subtitle: string;
  hero: HeroPresetId;
  heroName: string;
  theme: ArenaThemeId;
  objective: ChapterObjective;
  surviveSeconds?: number;
  mapX: number; // 0..1000 SVG coords
  mapY: number; // 0..640 SVG coords
  eraTip: string;
  curseLabel?: string; // e.g., Hera's grudge modifier in Hercules chapters
  signatureAbility: {
    id: string;
    label: string;
    shortDesc: string;
    energyCost: number;
    cooldown: number;
  };
  allyAssist?: {
    id: string;
    label: string;
    shortDesc: string;
    energyCost: number;
    cooldown: number;
  };
  introDialogue: DialogueLine[];
  midTitle?: string;
  midDialogue?: DialogueLine[];
  outroDialogue: DialogueLine[];
  enemies: EnemySpawn[];
  waves?: StageWaveDef[];
  bossWaveBanner?: string;
  bossChronicle?: string;
  boss?: BossDef;
  obstacles: ObstacleDef[];
  reward: ChapterReward;
  storyObjective?: StoryObjectiveDef;
  requiresId?: string;
}

export interface RelicLoadoutPreset {
  id: string;
  name: string;
  relicIds: MinorRelicId[];
}

export interface ProgressState {
  completedIds: string[];
  ambrosia: number;
  weaponRank: number;
  healthRank: number;
  energyRank: number;
  unlockedBlessings: BlessingId[];
  unlockedRelics: RelicId[];
  activeOath: StyxOathId;
  forgeUnlocked: boolean;
  styxUnlocked: boolean;
  totalDefeated: number;
  muted: boolean;
  pantheonDevotion: Record<PantheonDeityId, number>;
  patronDeity: PantheonDeityId;
  unlockedMasteryPerks: string[];
  unlockedMinorRelics: MinorRelicId[];
  equippedMinorRelics: MinorRelicId[];
  minorRelicRanks?: Partial<Record<MinorRelicId, number>>;
  relicLoadouts?: RelicLoadoutPreset[];
}

export interface CodexEntry {
  id: string;
  name: string;
  sprite: CharacterSpriteId;
  category: 'gods' | 'heroes' | 'monsters';
  role: string;
  relations: string;
  powers: string;
  weapon: string;
  source: 'Apollodorus' | 'Hesiod' | 'Tradition' | 'Game Invention';
  accent: string;
  description: string;
}

export interface CombatSnapshot {
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  stamina: number;
  maxStamina: number;
  exhausted: boolean;
  flasks: number;
  maxFlasks: number;
  shieldActive: boolean;
  mirrorActive: boolean;
  cloakActive: boolean;
  bossName: string;
  bossTitle: string;
  bossHp: number;
  bossMaxHp: number;
  bossImmortal: boolean;
  bossPhase: number;
  bossStatus: string;
  objectiveText: string;
  surviveRemaining: number;
  elapsed: number;
  enemiesRemaining: number;
  comboCount: number;
  totalComboHits: number;
  totalDamageDealt: number;
  amphoraeSmashed: number;
  wave: number;
  totalWaves: number;
  ambrosiaPicked: number;
  bannerText: string;
  chronicleText?: string;
  wheelOpen: boolean;
  abilities: Array<AbilityDef & { remainingCd: number; usable: boolean }>;
  outcome: 'playing' | 'victory' | 'defeat';
  hintText: string;
  heroPosNorm: { x: number; y: number }; // For anchoring radial ability wheel
  curseLabel?: string;
  bossIntro?: {
    id: number;
    sprite: CharacterSpriteId;
    name: string;
    title: string;
    immortal: boolean;
  } | null;
  storyInterlude?: {
    id: number;
    title: string;
    lines: DialogueLine[];
  } | null;
  lastCast?: {
    seq: number;
    id: string;
    label: string;
    color: string;
    secondaryColor: string;
    heavy: boolean;
  } | null;
  lastBurst?: CombatBurstEvent | null;
  storyObjective?: CombatObjectiveStatus | null;
}

export interface CombatBurstEvent {
  seq: number;
  kind: 'heavy_combo' | 'god_power';
  label: string;
  xNorm: number;
  yNorm: number;
  color: string;
  secondaryColor: string;
  heavy: boolean;
  angle?: number;
}
