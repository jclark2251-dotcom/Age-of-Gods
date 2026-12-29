import { getArenaBackgroundUrl } from './assets';
import { sound } from './audio';
import { STYX_OATHS } from './data/upgrades';
import { drawCharacter } from './spriteRenderer';
import { getMinorRelicRank, getMinorRelicStats } from './data/minorRelics';
import { devotionRank } from './storage';
import { resolveWeatherPreset, WeatherParticleSystem } from './weather';
import type {
  AbilityDef,
  ArenaThemeId,
  ChapterDef,
  CharacterSpriteId,
  CombatBurstEvent,
  CombatSnapshot,
  DialogueLine,
  InterludeBoon,
  ProgressState,
  StoryObjectiveKind,
  StoryPropKind,
} from './types';

export const ARENA_W = 960;
export const ARENA_H = 560;

// Playable courtyard bounds sitting cleanly inside the illustrated temple walls
const PLAY_LEFT = 148;
const PLAY_RIGHT = ARENA_W - 148;
const PLAY_TOP = 128;
const PLAY_BOTTOM = ARENA_H - 74;

interface EnemyEntity {
  id: number;
  sprite: CharacterSpriteId;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  isBoss: boolean;
  immortal: boolean;
  facing: 1 | -1;
  stunTimer: number;
  hitFlash: number;
  attackCd: number;
  state: 'chase' | 'windup' | 'attack' | 'recover';
  stateTimer: number;
  mechanic: string;
  phase: number;
  regenTimer: number;
  swing: number;
  poisonTicks: number;
  poisonTimer: number;
  hpLag: number;
}

interface AllyEntity {
  sprite: CharacterSpriteId;
  name: string;
  x: number;
  y: number;
  facing: 1 | -1;
  swing: number;
  attackCd: number;
}

interface Amphora {
  x: number;
  y: number;
  broken: boolean;
  hasHeal: boolean;
}

interface StoryProp {
  x: number;
  y: number;
  kind: StoryPropKind;
  label: string;
  broken: boolean;
}

interface Pickup {
  x: number;
  y: number;
  kind: 'ambrosia' | 'heal';
  value: number;
  life: number;
}

interface SlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth?: number;
}

interface Telegraph {
  kind: 'circle' | 'line' | 'cone';
  x: number;
  y: number;
  tx: number;
  ty: number;
  radius: number;
  angle: number;
  spread: number;
  elapsed: number;
  duration: number;
  color: string;
  onStrike: () => void;
  resolved: boolean;
  isGaze?: boolean;
}

interface HazardZone {
  x: number;
  y: number;
  radius: number;
  kind: 'poison' | 'slowtime' | 'fire' | 'decoy';
  life: number;
  maxLife: number;
  tick: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'dot' | 'spark' | 'shard' | 'star';
  gravity: number;
  drag: number;
  rot: number;
  vRot: number;
  length?: number;
}

interface ImpactStar {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  points: number;
  rot: number;
  life: number;
  maxLife: number;
}

type FloatingTextKind = 'dmg' | 'crit' | 'ability' | 'heal' | 'poison' | 'playerDmg' | 'status';

interface FloatingText {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  text: string;
  color: string;
  strokeColor: string;
  kind: FloatingTextKind;
  scale: number;
  rot: number;
  life: number;
  maxLife: number;
}

interface LightningArc {
  points: Array<{ x: number; y: number }>;
  life: number;
  color: string;
}

interface GroundDecal {
  kind: 'crater' | 'shards' | 'scorch';
  x: number;
  y: number;
  radius: number;
  rot: number;
  life: number;
  maxLife: number;
  color: string;
}

const ARENA_TINTS: Record<ArenaThemeId, string> = {
  crete: 'rgba(255, 240, 200, 0.03)',
  othrys: 'rgba(180, 60, 20, 0.06)',
  tartarus: 'rgba(16, 185, 129, 0.05)',
  styx: 'rgba(38, 22, 80, 0.08)',
  thessaly: 'rgba(22, 46, 108, 0.10)',
  arima: 'rgba(77, 124, 15, 0.09)',
  casius: 'rgba(88, 28, 135, 0.10)',
  gorgon: 'rgba(6, 78, 59, 0.06)',
  nemea: 'rgba(217, 119, 6, 0.06)',
  lerna: 'rgba(15, 118, 110, 0.06)',
  underworld: 'rgba(68, 24, 110, 0.08)',
  labyrinth: 'rgba(180, 83, 9, 0.04)',
  cyclops_cave: 'rgba(254, 243, 199, 0.04)',
  colchis: 'rgba(202, 138, 4, 0.05)',
};

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function dist(ax: number, ay: number, bx: number, by: number) {
  return Math.hypot(bx - ax, by - ay);
}

export class CombatEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private chapter: ChapterDef;
  private progress: ProgressState;
  private onSnapshot: (snap: CombatSnapshot) => void;
  private onFinish: (
    outcome: 'victory' | 'defeat',
    bonusAmbrosia: number,
    objectiveResult?: { title: string; rewardAmbrosia: number }
  ) => void;

  private bgImage: HTMLImageElement | null = null;
  private bgReady = false;

  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;
  private animTime = 0;
  private snapshotAcc = 0;
  private hitstop = 0;
  private shake = 0;
  private shakeTrauma = 0;
  private shakeDirX = 0;
  private shakeDirY = 0;
  private shakeKick = 0;
  private impactFlash = 0;
  private impactFlashColor = '#fef08a';
  private wheelOpen = false;
  private externalPause = false;
  private bossIntroSeq = 0;
  private currentBossIntro: CombatSnapshot['bossIntro'] = null;
  private storyInterludeSeq = 0;
  private currentStoryInterlude: CombatSnapshot['storyInterlude'] = null;
  private shownWaveInterludes = new Set<string>();
  private midDialogueShown = false;
  private pendingBossSpawn = false;
  private castSeq = 0;
  private lastCast: CombatSnapshot['lastCast'] = null;
  private burstSeq = 0;
  private lastBurst: CombatBurstEvent | null = null;
  private outcome: 'playing' | 'victory' | 'defeat' = 'playing';

  private keys = new Set<string>();
  private vmx = 0;
  private vmy = 0;
  private aimX = ARENA_W * 0.72;
  private aimY = ARENA_H * 0.52;
  private reducedMotion = false;

  // Waves & Drops
  private wave = 1;
  private totalWaves = 2;
  private waveBanner = '';
  private chronicleText = '';
  private waveBannerTimer = 2.4;
  private ambrosiaPicked = 0;
  private surviveWave2Triggered = false;
  private surviveWave3Triggered = false;

  // Player state
  private px = 270;
  private py = ARENA_H * 0.56;
  private pFacing: 1 | -1 = 1;
  private pHp = 120;
  private pMaxHp = 120;
  private pEnergy = 60;
  private pMaxEnergy = 100;
  private pStamina = 100;
  private pMaxStamina = 100;
  private pStaminaDelay = 0;
  private pExhaustedTimer = 0;
  private pWarnCd = 0;
  private pFlasks = 2;
  private pMaxFlasks = 2;
  private pShield = false;
  private pMirrorTimer = 0;
  private pCloakTimer = 0;
  private pHasteTimer = 0;
  private pDodgeTimer = 0;
  private pDodgeCd = 0;
  private pDodgeDx = 1;
  private pDodgeDy = 0;
  private pInvuln = 0;
  private pAttackTimer = 0;
  private pSwingProgress = 0;
  private pCombo = 0;
  private pComboReset = 0;
  private totalComboHits = 0;
  private totalDamageDealt = 0;
  private amphoraeSmashed = 0;
  private pHitFlash = 0;
  private pSlowed = false;
  private pWeakenedTimer = 0;
  private afterimages: Array<{ x: number; y: number; life: number }> = [];

  // Computed RPG stats
  private baseDamage = 24;
  private energyGainMult = 1;
  private staminaRegenMult = 1;
  private knockbackMult = 1;
  private speedMult = 1;
  private cdMult = 1;
  private dmgTakenMult = 1;
  private reflectMult = 1;

  // Combat objects
  private nextId = 1;
  private enemies: EnemyEntity[] = [];
  private allies: AllyEntity[] = [];
  private amphorae: Amphora[] = [];
  private storyProps: StoryProp[] = [];
  private objProgress = 0;
  private objCompleted = false;
  private pickups: Pickup[] = [];
  private slashes: SlashArc[] = [];
  private shockwaves: Shockwave[] = [];
  private telegraphs: Telegraph[] = [];
  private hazards: HazardZone[] = [];
  private particles: Particle[] = [];
  private impactStars: ImpactStar[] = [];
  private decals: GroundDecal[] = [];
  private texts: FloatingText[] = [];
  private arcs: LightningArc[] = [];
  private weather: WeatherParticleSystem;
  private hintText = '';

  // Abilities
  private abilities: AbilityDef[] = [];
  private cooldowns: Record<string, number> = {};

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundResize: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    chapter: ChapterDef,
    progress: ProgressState,
    onSnapshot: (snap: CombatSnapshot) => void,
    onFinish: (
      outcome: 'victory' | 'defeat',
      bonusAmbrosia: number,
      objectiveResult?: { title: string; rewardAmbrosia: number }
    ) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.chapter = chapter;
    this.progress = progress;
    this.onSnapshot = onSnapshot;
    this.onFinish = onFinish;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.weather = new WeatherParticleSystem(
      resolveWeatherPreset(chapter.theme),
      ARENA_W,
      ARENA_H,
      chapter.theme,
      1
    );

    const img = new Image();
    img.src = getArenaBackgroundUrl(chapter.theme);
    img.onload = () => {
      this.bgImage = img;
      this.bgReady = true;
    };

    this.initStatsAndEntities();

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundResize = this.resize.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('resize', this.boundResize);

    this.resize();
    this.emitSnapshot();
  }

  private initStatsAndEntities() {
    const p = this.progress;
    const zeusRank = devotionRank(p.pantheonDevotion?.zeus ?? 0);
    const heraRank = devotionRank(p.pantheonDevotion?.hera ?? 0);
    const poseidonRank = devotionRank(p.pantheonDevotion?.poseidon ?? 0);
    const hadesRank = devotionRank(p.pantheonDevotion?.hades ?? 0);
    const perks = p.unlockedMasteryPerks ?? [];
    const minorRelics = p.equippedMinorRelics ?? [];
    const hasVigor = perks.includes('ambrosial_vigor');
    const hasSwift = perks.includes('swift_cadence');
    const hasDynamo = perks.includes('aether_dynamo');
    const laurel = minorRelics.includes('laurel_charm')
      ? getMinorRelicStats('laurel_charm', getMinorRelicRank(p, 'laurel_charm'))
      : null;
    const olive = minorRelics.includes('olive_vial')
      ? getMinorRelicStats('olive_vial', getMinorRelicRank(p, 'olive_vial'))
      : null;
    const anklet = minorRelics.includes('hermes_anklet')
      ? getMinorRelicStats('hermes_anklet', getMinorRelicRank(p, 'hermes_anklet'))
      : null;
    const buckler = minorRelics.includes('bronze_buckler')
      ? getMinorRelicStats('bronze_buckler', getMinorRelicRank(p, 'bronze_buckler'))
      : null;
    const pendulum = minorRelics.includes('delphi_compass')
      ? getMinorRelicStats('delphi_compass', getMinorRelicRank(p, 'delphi_compass'))
      : null;

    this.pMaxHp = 100 + p.healthRank * 16 + heraRank * 10 + (hasVigor ? 35 : 0) + (olive?.maxHpBonus ?? 0);
    this.pHp = this.pMaxHp;
    this.pMaxEnergy = 100 + p.energyRank * 8;
    this.pEnergy = 50;
    this.baseDamage = Math.round((21 + p.weaponRank * 4) * (1 + zeusRank * 0.03) * (laurel?.attackMult ?? 1));
    this.pMaxFlasks = 2 + (p.unlockedBlessings.includes('demeter') ? 1 : 0);
    this.pFlasks = this.pMaxFlasks;
    this.pShield = p.unlockedBlessings.includes('hera') || heraRank >= 3;
    this.energyGainMult =
      (1 + p.energyRank * 0.08 + (p.activeOath === 'nike' ? 0.25 : 0) + zeusRank * 0.04) *
      (pendulum?.energyGainMult ?? 1);
    this.staminaRegenMult = (hasSwift ? 1.2 : 1) * (anklet?.staminaRegenMult ?? 1);
    this.pStamina = this.pMaxStamina;
    this.pStaminaDelay = 0;
    this.pExhaustedTimer = 0;
    this.knockbackMult =
      (1 + (p.activeOath === 'bia' ? 0.35 : 0) + (p.unlockedBlessings.includes('poseidon') ? 0.3 : 0) + poseidonRank * 0.06) *
      (buckler?.knockbackMult ?? 1);
    this.speedMult =
      (1 + (p.activeOath === 'zelus' ? 0.16 : 0) + poseidonRank * 0.03) *
      (hasSwift ? 1.15 : 1) *
      (anklet?.speedMult ?? 1);
    this.cdMult =
      (p.unlockedBlessings.includes('apollo') ? 0.82 : 1) *
      (1 - hadesRank * 0.03) *
      (hasDynamo ? 0.75 : 1) *
      (pendulum?.cdMult ?? 1);
    this.dmgTakenMult =
      (p.unlockedRelics.includes('lion_cloak') ? 0.82 : 1) *
      (1 - heraRank * 0.03) *
      (buckler?.dmgTakenMult ?? 1) *
      (this.chapter.curseLabel ? 1.1 : 1);
    this.reflectMult = p.unlockedBlessings.includes('athena') ? 1.35 : 1;

    if (p.activeOath === 'kratos') {
      this.baseDamage = Math.round(this.baseDamage * 1.2);
    }

    const oath = STYX_OATHS.find((o) => o.id === p.activeOath) ?? STYX_OATHS[0];

    this.abilities = [
      { ...this.chapter.signatureAbility, slotKey: '1', kind: 'signature' },
      this.chapter.allyAssist
        ? { ...this.chapter.allyAssist, slotKey: '2', kind: 'ally' }
        : {
            id: 'rally_strike',
            slotKey: '2',
            label: 'Sky Strike',
            shortDesc: 'Focused leap burst hitting close foes.',
            energyCost: 26,
            cooldown: 6,
            kind: 'ally',
          },
      {
        id: 'styx_surge',
        slotKey: '3',
        label: `${oath.deity} Surge`,
        shortDesc: 'Brief burst of speed, power, and energy.',
        energyCost: 20,
        cooldown: 11,
        kind: 'oath',
      },
      {
        id: 'healing_flask',
        slotKey: '4',
        label: 'Healing Flask',
        shortDesc: 'Restore 34% of maximum health.',
        energyCost: 0,
        cooldown: 2,
        isFlask: true,
        kind: 'flask',
      },
    ];

    this.hintText = this.chapter.eraTip;

    // Place breakable clay amphora vases around the courtyard
    this.amphorae = [
      { x: PLAY_LEFT + 62, y: PLAY_TOP + 54, broken: false, hasHeal: true },
      { x: PLAY_RIGHT - 62, y: PLAY_TOP + 54, broken: false, hasHeal: false },
      { x: PLAY_LEFT + 62, y: PLAY_BOTTOM - 46, broken: false, hasHeal: false },
      { x: PLAY_RIGHT - 62, y: PLAY_BOTTOM - 46, broken: false, hasHeal: true },
      { x: ARENA_W * 0.5, y: PLAY_TOP + 34, broken: false, hasHeal: false },
    ];

    // Place interactive myth-linked Story Props when this chapter uses a prop objective
    this.storyProps = [];
    this.objProgress = 0;
    this.objCompleted = false;
    const obj = this.chapter.storyObjective;
    if (obj && obj.kind === 'prop_break' && obj.propKind) {
      const slots: Array<[number, number]> =
        obj.target === 2
          ? [
              [ARENA_W * 0.44, PLAY_TOP + 96],
              [ARENA_W * 0.58, PLAY_BOTTOM - 96],
            ]
          : [
              [PLAY_LEFT + 135, PLAY_TOP + 86],
              [PLAY_RIGHT - 135, ARENA_H * 0.52],
              [PLAY_LEFT + 215, PLAY_BOTTOM - 86],
            ];
      slots.slice(0, obj.target).forEach(([x, y]) => {
        this.storyProps.push({
          x,
          y,
          kind: obj.propKind!,
          label: obj.propLabel ?? 'Target',
          broken: false,
        });
      });
    }

    // Add thematic AI allies fighting beside the player in key battles!
    if (this.chapter.id === 'crete') {
      this.allies.push({
        sprite: 'curete',
        name: 'Curete',
        x: 240,
        y: 230,
        facing: 1,
        swing: 0,
        attackCd: 1.4,
      });
    } else if (this.chapter.id === 'thessaly') {
      this.allies.push(
        { sprite: 'poseidon', name: 'Poseidon', x: 240, y: 215, facing: 1, swing: 0, attackCd: 1.1 },
        { sprite: 'hades', name: 'Hades', x: 240, y: 405, facing: 1, swing: 0, attackCd: 1.4 }
      );
    }

    // Multi-wave pacing so every chapter builds tension and tells its story
    this.totalWaves =
      this.chapter.objective === 'survive'
        ? 3
        : this.chapter.waves && this.chapter.waves.length > 0
          ? this.chapter.waves.length + (this.chapter.boss ? 1 : 0)
          : !this.chapter.boss
            ? 1
            : 2;
    this.spawnWave(1);
  }

  private refreshCourtyardAmphorae(maxRestore = 3) {
    let restored = 0;
    for (const vase of this.amphorae) {
      if (vase.broken && restored < maxRestore) {
        vase.broken = false;
        vase.hasHeal = restored % 2 === 0;
        restored += 1;
        this.spawnSparks(
          vase.x,
          vase.y - 8,
          -Math.PI / 2,
          vase.hasHeal ? '#4ade80' : '#facc15',
          10,
          Math.PI * 1.4,
          65,
          165
        );
      }
    }
    if (restored > 0) {
      this.spawnText(this.px, this.py - 56, 'AMPHORAE RESTORED', '#fde68a', 'status');
    }
  }

  private openStoryInterlude(title: string, lines: DialogueLine[]) {
    this.storyInterludeSeq += 1;
    this.currentStoryInterlude = {
      id: this.storyInterludeSeq,
      title,
      lines,
    };
    this.externalPause = true;
    this.wheelOpen = false;
    this.keys.clear();
    this.vmx = 0;
    this.vmy = 0;
  }

  private spawnWave(waveNum: number) {
    this.wave = waveNum;

    if (this.chapter.objective === 'survive') {
      this.waveBanner = 'Wave I · Hold the Summit of Othrys!';
      this.chronicleText = 'Endure Cronus’s scythe until Metis’s potion frees the Olympians below.';
      this.waveBannerTimer = 3.6;
      if (this.chapter.boss) {
        this.spawnBossEncounter();
      }
      return;
    }

    const customWaves = this.chapter.waves ?? [];
    if (customWaves.length > 0 && waveNum <= customWaves.length) {
      const w = customWaves[waveNum - 1];
      this.waveBanner = w.banner;
      this.chronicleText = w.chronicle;
      this.waveBannerTimer = 3.8;
      if (w.refreshAmphorae) {
        this.refreshCourtyardAmphorae(3);
      }

      const count = w.enemies.length;
      w.enemies.forEach((sp, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const totalRows = Math.max(1, Math.ceil(count / 2));
        const ySpan = 220;
        const xPos = 615 + col * 92 + ((i * 19) % 28);
        const yPos =
          totalRows === 1
            ? 295 + (col === 0 ? -48 : 48)
            : 195 + (row / Math.max(1, totalRows - 1)) * ySpan + (col === 1 ? 24 : -14);
        this.enemies.push(
          this.createEnemy(sp.sprite, sp.name, xPos, yPos, sp.hp, sp.speed, sp.damage, sp.radius, false, false, sp.role)
        );
      });

      sound.playUiClick();

      const interludeKey = `wave_${waveNum}`;
      if (w.interlude && w.interlude.length > 0 && !this.shownWaveInterludes.has(interludeKey)) {
        this.shownWaveInterludes.add(interludeKey);
        this.openStoryInterlude(w.interludeTitle ?? this.chapter.midTitle ?? 'Mid-Battle Chronicle', w.interlude);
      }
      this.emitSnapshot();
      return;
    }

    if (customWaves.length === 0 && waveNum === 1 && this.totalWaves === 2) {
      this.waveBanner = 'Wave I · Break the Vanguard!';
      this.chronicleText = '';
      this.waveBannerTimer = 2.6;
      const baseList =
        this.chapter.enemies.length > 0
          ? this.chapter.enemies
          : [
              { sprite: 'guard' as const, name: 'Bronze Guard', hp: 56, speed: 102, damage: 10, radius: 18, role: 'scout' as const },
              { sprite: 'guard' as const, name: 'Bronze Guard', hp: 56, speed: 106, damage: 10, radius: 18, role: 'scout' as const },
            ];
      baseList.slice(0, 3).forEach((sp, i) => {
        this.enemies.push(this.createEnemy(sp.sprite, sp.name, 620 + (i % 2) * 80, 210 + i * 95, sp.hp, sp.speed, sp.damage, sp.radius, false, false, sp.role));
      });
      this.enemies.push(this.createEnemy('guard', 'Bronze Flanker', 710, 385, 52, 118, 9, 17, false, false, 'scout'));
      return;
    }

    if (this.chapter.boss) {
      this.refreshCourtyardAmphorae(2);
      if (this.chapter.midDialogue && this.chapter.midDialogue.length > 0 && !this.midDialogueShown) {
        this.midDialogueShown = true;
        this.pendingBossSpawn = true;
        this.openStoryInterlude(this.chapter.midTitle ?? 'Before the Climax', this.chapter.midDialogue);
        this.emitSnapshot();
        return;
      }
      this.spawnBossEncounter();
    }
  }

  private spawnBossEncounter() {
    if (!this.chapter.boss) return;
    const b = this.chapter.boss;
    this.waveBanner =
      this.chapter.bossWaveBanner ??
      (this.totalWaves > 1 ? `Wave ${this.wave} · ${b.name} Enters!` : `${b.name} Approaches!`);
    this.chronicleText = this.chapter.bossChronicle ?? '';
    this.waveBannerTimer = 3.6;
    this.bossIntroSeq += 1;
    this.currentBossIntro = {
      id: this.bossIntroSeq,
      sprite: b.sprite,
      name: b.name,
      title: b.title,
      immortal: b.immortal,
    };
    this.externalPause = true;
    this.wheelOpen = false;
    this.keys.clear();
    this.vmx = 0;
    this.vmy = 0;
    sound.playBossIntro();
    this.addShake(18);
    this.triggerFlash('#fde047', 0.28);
    this.shockwaves.push({ x: 685, y: ARENA_H * 0.54, radius: 16, maxRadius: 195, color: '#e5b23c', life: 0.55, maxLife: 0.55 });
    this.spawnSparks(685, ARENA_H * 0.54 - 10, 0, '#facc15', 26, Math.PI * 2, 130, 360);
    this.spawnImpactStar(685, ARENA_H * 0.54 - 10, '#fef08a', 76);
    this.enemies.push(
      this.createEnemy(b.sprite, b.name, 685, ARENA_H * 0.54, b.hp, b.speed, b.damage, b.radius, true, b.immortal, b.mechanic)
    );
    if (this.chapter.objective === 'survive' && this.chapter.enemies.length > 0) {
      const sp = this.chapter.enemies[0];
      this.enemies.push(this.createEnemy(sp.sprite, sp.name, 620, 220, sp.hp, sp.speed, sp.damage, sp.radius, false, false, sp.role));
    }
    this.emitSnapshot();
  }

  private createEnemy(
    sprite: CharacterSpriteId,
    name: string,
    x: number,
    y: number,
    hp: number,
    speed: number,
    damage: number,
    radius: number,
    isBoss: boolean,
    immortal: boolean,
    mechanic: string
  ): EnemyEntity {
    const actHpScale = this.chapter.order >= 7 ? 1.14 : this.chapter.order >= 4 ? 1.06 : 1.0;
    const actDmgScale = this.chapter.order >= 7 ? 1.1 : this.chapter.order >= 4 ? 1.05 : 1.0;
    const scaledHp = Math.round(hp * (isBoss ? 1.42 : 1.28) * actHpScale);
    const scaledSpeed = Math.round(speed * (isBoss ? 1.1 : 1.07));
    const scaledDmg = Math.round(damage * (isBoss ? 1.32 : 1.25) * actDmgScale);

    return {
      id: this.nextId++,
      sprite,
      name,
      x: clamp(x, PLAY_LEFT + 20, PLAY_RIGHT - 20),
      y: clamp(y, PLAY_TOP + 20, PLAY_BOTTOM - 20),
      vx: 0,
      vy: 0,
      radius,
      hp: scaledHp,
      maxHp: scaledHp,
      speed: scaledSpeed,
      damage: scaledDmg,
      isBoss,
      immortal,
      facing: -1,
      stunTimer: 0,
      hitFlash: 0,
      attackCd: 0.85 + Math.random() * 0.45,
      state: 'chase',
      stateTimer: 0,
      mechanic,
      phase: 1,
      regenTimer: 6,
      swing: 0,
      poisonTicks: 0,
      poisonTimer: 0,
      hpLag: scaledHp,
    };
  }

  public start() {
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(rawDt, 0.05);

      this.animTime += dt;
      if (!this.wheelOpen && !this.externalPause && this.outcome === 'playing') {
        if (this.hitstop > 0) {
          this.hitstop = Math.max(0, this.hitstop - dt);
          // Let impact flash gently settle while hitstop holds entities frozen
          this.impactFlash = Math.max(0, this.impactFlash - dt * 1.1);
        } else {
          this.update(dt);
        }
      }

      this.render();
      this.snapshotAcc += dt;
      if (this.snapshotAcc >= 0.05) {
        this.snapshotAcc = 0;
        this.emitSnapshot();
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('resize', this.boundResize);
  }

  public resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(ARENA_W * dpr);
    this.canvas.height = Math.round(ARENA_H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public setAim(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    this.aimX = clamp(((clientX - rect.left) / rect.width) * ARENA_W, 0, ARENA_W);
    this.aimY = clamp(((clientY - rect.top) / rect.height) * ARENA_H, 0, ARENA_H);
  }

  public setVirtualMove(dx: number, dy: number) {
    this.vmx = dx;
    this.vmy = dy;
  }

  public dismissBossIntro() {
    if (!this.externalPause && !this.currentBossIntro) return;
    this.externalPause = false;
    this.currentBossIntro = null;
    this.addShake(10, 1, 0);
    this.emitSnapshot();
  }

  public dismissStoryInterlude(boon?: InterludeBoon) {
    if (!this.currentStoryInterlude) return;
    this.currentStoryInterlude = null;
    this.externalPause = false;
    if (boon) {
      if (boon.kind === 'heal') {
        this.pHp = Math.min(this.pMaxHp, this.pHp + boon.value);
        this.spawnText(this.px, this.py - 48, `+${boon.value} HP`, '#4ade80', 'heal');
        this.spawnSkillCastBurst(this.px, this.py - 8, '#4ade80', '#fde68a', 96, 16, 4);
        sound.playHeal();
      } else if (boon.kind === 'energy') {
        this.gainEnergy(boon.value);
        this.spawnText(this.px, this.py - 48, `+${boon.value} ENERGY`, '#38bdf8', 'status');
        this.spawnSkillCastBurst(this.px, this.py - 8, '#38bdf8', '#fef08a', 105, 18, 4);
        sound.playHeal();
      } else if (boon.kind === 'ambrosia') {
        this.ambrosiaPicked += boon.value;
        this.spawnText(this.px, this.py - 48, `+${boon.value} AMBROSIA`, '#facc15', 'status');
        this.spawnSkillCastBurst(this.px, this.py - 8, '#facc15', '#ffffff', 96, 16, 3);
        sound.playUiClick();
      } else if (boon.kind === 'shield') {
        this.pShield = true;
        this.spawnText(this.px, this.py - 48, 'SHIELD WARD', '#e9d5ff', 'status');
        this.spawnSkillCastBurst(this.px, this.py - 8, '#c084fc', '#fde68a', 110, 18, 5);
        sound.playShieldReflect();
      }
    }
    if (this.pendingBossSpawn) {
      this.pendingBossSpawn = false;
      this.spawnBossEncounter();
      return;
    }
    this.emitSnapshot();
  }

  public toggleWheel(force?: boolean) {
    if (this.outcome !== 'playing' || this.externalPause) return;
    const next = force !== undefined ? force : !this.wheelOpen;
    if (next !== this.wheelOpen) {
      this.wheelOpen = next;
      sound.playWheelToggle(next);
      this.emitSnapshot();
    }
  }

  public triggerBasicAttack() {
    if (this.wheelOpen || this.externalPause || this.outcome !== 'playing' || this.pAttackTimer > 0 || this.pDodgeTimer > 0) {
      return;
    }

    const nextCombo = this.pComboReset > 0 ? (this.pCombo % 3) + 1 : 1;
    const staminaCost = nextCombo === 3 ? 28 : 18;
    if (this.pExhaustedTimer > 0 || this.pStamina < staminaCost) {
      if (this.pWarnCd <= 0) {
        this.spawnText(
          this.px,
          this.py - 46,
          this.pExhaustedTimer > 0 ? 'WINDED' : 'LOW STAMINA',
          '#f59e0b',
          'status'
        );
        sound.playWarning();
        this.pWarnCd = 0.45;
      }
      return;
    }

    this.spendStamina(staminaCost);

    const dx = this.aimX - this.px;
    const dy = this.aimY - this.py;
    const angle = Math.hypot(dx, dy) > 8 ? Math.atan2(dy, dx) : this.pFacing === 1 ? 0 : Math.PI;
    this.pFacing = Math.cos(angle) >= 0 ? 1 : -1;

    this.pCombo = nextCombo;
    this.pComboReset = 0.92;
    // Deliberate post-finisher recovery pause prevents mindless combo looping
    this.pAttackTimer = this.pCombo === 3 ? 0.46 : 0.24;
    this.pSwingProgress = 1;
    sound.playSwing(this.pCombo);

    // Bold sweeping slash arc on canvas
    this.slashes.push({
      x: this.px + Math.cos(angle) * 28,
      y: this.py + Math.sin(angle) * 18 - 10,
      angle,
      radius: this.pCombo === 3 ? 72 : 56,
      color: this.pCombo === 3 ? '#facc15' : '#fef3c7',
      life: this.pCombo === 3 ? 0.2 : 0.16,
      maxLife: this.pCombo === 3 ? 0.2 : 0.16,
    });

    // Subtle swing spark trail
    this.spawnSparks(
      this.px + Math.cos(angle) * 44,
      this.py + Math.sin(angle) * 28 - 8,
      angle,
      this.pCombo === 3 ? '#facc15' : '#fef3c7',
      this.pCombo === 3 ? 9 : 4,
      0.95,
      110,
      250
    );
    if (this.pCombo === 3) {
      this.addShake(3.5, Math.cos(angle), Math.sin(angle));
      this.burstSeq += 1;
      const heroFinisher = this.getHeroFinisherMeta();
      this.lastBurst = {
        seq: this.burstSeq,
        kind: 'heavy_combo',
        label: heroFinisher.label,
        xNorm: (this.px + Math.cos(angle) * 38) / ARENA_W,
        yNorm: (this.py + Math.sin(angle) * 24 - 8) / ARENA_H,
        color: heroFinisher.primary,
        secondaryColor: heroFinisher.secondary,
        heavy: true,
        angle,
      };
      this.shockwaves.push({
        x: this.px + Math.cos(angle) * 36,
        y: this.py + Math.sin(angle) * 24 - 6,
        radius: 14,
        maxRadius: 115,
        color: heroFinisher.primary,
        life: 0.28,
        maxLife: 0.28,
        lineWidth: 5.5,
      });
      this.emitSnapshot();
    }

    const reach = this.pCombo === 3 ? 104 : 88;
    const dmgBase = this.pCombo === 3 ? this.baseDamage * 1.4 : this.baseDamage;
    const weakMult = this.pWeakenedTimer > 0 ? 0.65 : 1;

    // Tactile forward lunge
    this.px = clamp(this.px + Math.cos(angle) * 18, PLAY_LEFT, PLAY_RIGHT);
    this.py = clamp(this.py + Math.sin(angle) * 12, PLAY_TOP, PLAY_BOTTOM);

    // Check breakable clay amphora vases!
    for (const vase of this.amphorae) {
      if (vase.broken) continue;
      if (dist(this.px + Math.cos(angle) * 32, this.py + Math.sin(angle) * 24, vase.x, vase.y) < 58) {
        this.breakAmphora(vase);
      }
    }

    // Check interactive myth Story Props!
    for (const prop of this.storyProps) {
      if (prop.broken) continue;
      if (dist(this.px + Math.cos(angle) * 32, this.py + Math.sin(angle) * 24, prop.x, prop.y) < 62) {
        this.activateStoryProp(prop);
      }
    }

    let landed = false;
    let maxHitCrit = false;
    const perks = this.progress.unlockedMasteryPerks ?? [];
    const hasKeener = perks.includes('keener_blade');
    const hasExecutioner = perks.includes('olympian_executioner');
    const hasSmite = perks.includes('aether_smite');
    const hasVampiric = perks.includes('vampiric_grace');
    const minorRelics = this.progress.equippedMinorRelics ?? [];
    const cinder = minorRelics.includes('forge_cinder')
      ? getMinorRelicStats('forge_cinder', getMinorRelicRank(this.progress, 'forge_cinder'))
      : null;
    const nemesis = minorRelics.includes('nemesis_scale')
      ? getMinorRelicStats('nemesis_scale', getMinorRelicRank(this.progress, 'nemesis_scale'))
      : null;
    const critChance = (hasKeener ? 0.15 : 0) + (nemesis?.critChanceBonus ?? 0);

    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue;
      const d = dist(this.px, this.py, enemy.x, enemy.y);
      if (d <= reach + enemy.radius) {
        let dmg = dmgBase * weakMult * (this.pCombo === 3 ? (cinder?.finisherMult ?? 1) : 1);
        let isCrit = this.pCombo === 3 || (critChance > 0 && Math.random() < critChance);
        if (enemy.stunTimer > 0) {
          dmg *= this.reflectMult;
          isCrit = true;
        }
        if (isCrit) {
          dmg *= (hasExecutioner ? 1.6 : 1.0) * (nemesis?.critDamageMult ?? 1.0);
        }
        if (hasSmite && this.pEnergy >= this.pMaxEnergy * 0.6) {
          dmg *= 1.25;
        }
        if (enemy.mechanic === 'lion_armor' && enemy.stunTimer <= 0) {
          const facingPlayer =
            (enemy.facing === 1 && this.px > enemy.x) || (enemy.facing === -1 && this.px < enemy.x);
          if (facingPlayer && this.pCombo < 3) dmg *= 0.68;
        }
        const push = (this.pCombo === 3 ? 34 : 18) * this.knockbackMult * (hasKeener ? 1.2 : 1);
        const finalDmg = Math.round(dmg);
        this.damageEnemy(
          enemy,
          finalDmg,
          Math.cos(angle) * push,
          Math.sin(angle) * push,
          false,
          { isCrit, hitAngle: angle, sparkColor: isCrit ? '#fbbf24' : '#fef08a' }
        );
        if (isCrit) maxHitCrit = true;
        this.totalComboHits += 1;
        landed = true;

        if (hasVampiric && (this.pCombo === 3 || isCrit)) {
          const leech = Math.max(2, Math.round(finalDmg * 0.10));
          if (this.pHp < this.pMaxHp) {
            this.pHp = Math.min(this.pMaxHp, this.pHp + leech);
            this.spawnText(this.px, this.py - 36, `+${leech} HP`, '#4ade80', 'heal');
            this.spawnSparks(this.px, this.py - 12, -Math.PI / 2, '#4ade80', 6, Math.PI, 60, 160);
          }
        }
      }
    }

    if (landed) {
      this.gainEnergy((this.pCombo === 3 ? 14 : 10) * this.energyGainMult);
      this.hitstop = maxHitCrit ? 0.058 : 0.028;
      this.addShake(maxHitCrit ? 9.5 : 4.5, Math.cos(angle), Math.sin(angle));
      if (maxHitCrit) {
        this.triggerFlash('#fde047', 0.14);
      }
      if (this.pCombo === 3) {
        this.advanceStoryObjective('heavy_finish', 1);
      }
    }
  }

  private breakAmphora(vase: Amphora) {
    vase.broken = true;
    this.amphoraeSmashed += 1;
    const minorRelics = this.progress.equippedMinorRelics ?? [];
    const cinder = minorRelics.includes('forge_cinder')
      ? getMinorRelicStats('forge_cinder', getMinorRelicRank(this.progress, 'forge_cinder'))
      : null;
    const olive = minorRelics.includes('olive_vial')
      ? getMinorRelicStats('olive_vial', getMinorRelicRank(this.progress, 'olive_vial'))
      : null;
    const coin = minorRelics.includes('styx_coin')
      ? getMinorRelicStats('styx_coin', getMinorRelicRank(this.progress, 'styx_coin'))
      : null;
    const staminaGain = 12 + (cinder?.amphoraStaminaBonus ?? 0);
    const healRatio = 0.18 + (olive?.healRatioBonus ?? 0);
    const ambrosiaVal = 5 + (coin?.amphoraAmbrosiaBonus ?? 0);
    this.pStamina = Math.min(this.pMaxStamina, this.pStamina + staminaGain);
    sound.playHit(false);
    this.addShake(3.2, 0, -1);
    this.spawnShards(vase.x, vase.y, '#b45309', 8);
    this.spawnShards(vase.x, vase.y, '#d97706', 6);
    this.spawnDecal('shards', vase.x, vase.y + 8, 22, '#9a3412', 11);
    this.spawnSparks(vase.x, vase.y - 6, -Math.PI / 2, '#fde68a', 8, 2.2, 90, 220);
    this.spawnImpactStar(vase.x, vase.y - 4, '#fef3c7', 26);
    this.pickups.push({
      x: vase.x + (Math.random() - 0.5) * 14,
      y: vase.y + (Math.random() - 0.5) * 10,
      kind: vase.hasHeal ? 'heal' : 'ambrosia',
      value: vase.hasHeal ? Math.round(this.pMaxHp * healRatio) : ambrosiaVal,
      life: 16,
    });
  }

  private advanceStoryObjective(kind: StoryObjectiveKind, amount = 1) {
    const obj = this.chapter.storyObjective;
    if (!obj || this.objCompleted || obj.kind !== kind) return;
    this.objProgress = Math.min(obj.target, this.objProgress + amount);
    if (this.objProgress >= obj.target) {
      this.objCompleted = true;
      this.ambrosiaPicked += obj.rewardAmbrosia;
      this.gainEnergy(25);
      this.pStamina = this.pMaxStamina;
      this.pExhaustedTimer = 0;
      this.waveBanner = `Objective Complete · ${obj.title}`;
      this.chronicleText = `+${obj.rewardAmbrosia} Ambrosia & Energy restored!`;
      this.waveBannerTimer = 3.2;
      this.spawnText(this.px, this.py - 64, 'OBJECTIVE COMPLETE!', '#fde047', 'status');
      this.spawnSkillCastBurst(this.px, this.py - 10, '#facc15', '#ffffff', 165, 28, 6);
      this.triggerFlash('#fde047', 0.22);
      sound.playShieldReflect();
    }
    this.emitSnapshot();
  }

  private activateStoryProp(prop: StoryProp) {
    prop.broken = true;
    this.pStamina = Math.min(this.pMaxStamina, this.pStamina + 14);
    const alive = this.enemies.filter((e) => e.hp > 0);
    if (prop.kind === 'shield') {
      sound.playShieldReflect();
      this.gainEnergy(15);
      this.spawnSkillCastBurst(prop.x, prop.y - 6, '#facc15', '#fef3c7', 165, 24, 4);
      this.spawnText(prop.x, prop.y - 36, 'CLANG! STUNNED', '#fde047', 'status');
      alive.forEach((e) => {
        if (dist(prop.x, prop.y, e.x, e.y) < 195 + e.radius) {
          e.stunTimer = Math.max(e.stunTimer, 1.6);
        }
      });
    } else if (prop.kind === 'chain') {
      sound.playThunder();
      this.gainEnergy(22);
      this.spawnShards(prop.x, prop.y, '#94a3b8', 14);
      this.spawnSkillCastBurst(prop.x, prop.y - 6, '#38bdf8', '#ffffff', 140, 22, 5);
      this.spawnText(prop.x, prop.y - 36, 'CHAIN BROKEN!', '#7dd3fc', 'status');
      const nearest = alive.sort((a, b) => dist(prop.x, prop.y, a.x, a.y) - dist(prop.x, prop.y, b.x, b.y))[0];
      if (nearest) {
        this.spawnLightning(prop.x, prop.y - 18, nearest.x, nearest.y - 10, '#38bdf8');
        this.damageEnemy(nearest, Math.round(this.baseDamage * 1.4), 0, 0, true, { sparkColor: '#38bdf8', textColor: '#7dd3fc' });
      }
    } else if (prop.kind === 'brazier') {
      sound.playHit(true);
      this.gainEnergy(14);
      this.spawnSkillCastBurst(prop.x, prop.y - 8, '#f97316', '#fde047', 175, 26, 4);
      this.spawnText(prop.x, prop.y - 36, 'TORCH LIT!', '#fdba74', 'status');
      alive.forEach((e) => {
        if (dist(prop.x, prop.y, e.x, e.y) < 205 + e.radius) {
          this.damageEnemy(e, 42, 0, 0, true, { sparkColor: '#f97316', textColor: '#fdba74' });
          e.regenTimer = Math.max(e.regenTimer, 9.5);
        }
      });
    } else if (prop.kind === 'standard') {
      sound.playShieldReflect();
      this.gainEnergy(20);
      this.pHasteTimer = Math.max(this.pHasteTimer, 2.2);
      this.spawnShards(prop.x, prop.y, '#9c3f26', 12);
      this.spawnSkillCastBurst(prop.x, prop.y - 8, '#f59e0b', '#fef3c7', 170, 24, 5);
      this.spawnText(prop.x, prop.y - 36, 'LINE BROKEN!', '#fde68a', 'status');
      alive.forEach((e) => {
        if (dist(prop.x, prop.y, e.x, e.y) < 210 + e.radius) {
          const ang = Math.atan2(e.y - prop.y, e.x - prop.x);
          e.x = clamp(e.x + Math.cos(ang) * 42, PLAY_LEFT, PLAY_RIGHT);
          e.y = clamp(e.y + Math.sin(ang) * 42, PLAY_TOP, PLAY_BOTTOM);
          e.stunTimer = Math.max(e.stunTimer, 1.0);
        }
      });
    } else if (prop.kind === 'egg') {
      sound.playHit(false);
      this.gainEnergy(15);
      this.spawnShards(prop.x, prop.y, '#34d399', 12);
      this.spawnSkillCastBurst(prop.x, prop.y - 6, '#10b981', '#d1fae5', 130, 18, 3);
      this.spawnText(prop.x, prop.y - 36, 'CLUTCH SEALED', '#6ee7b7', 'status');
      alive.forEach((e) => {
        if (dist(prop.x, prop.y, e.x, e.y) < 160 + e.radius) {
          this.damageEnemy(e, 34, 0, 0, true, { sparkColor: '#34d399', textColor: '#6ee7b7' });
        }
      });
    } else {
      sound.playShieldReflect();
      this.gainEnergy(20);
      this.pShield = true;
      this.spawnShards(prop.x, prop.y, '#c084fc', 12);
      this.spawnSkillCastBurst(prop.x, prop.y - 8, '#c084fc', '#fde68a', 150, 22, 4);
      this.spawnText(prop.x, prop.y - 36, 'WARD BROKEN', '#e9d5ff', 'status');
    }
    this.advanceStoryObjective('prop_break', 1);
  }

  private spendStamina(cost: number) {
    this.pStamina = Math.max(0, this.pStamina - cost);
    if (this.pStamina <= 0) {
      this.pExhaustedTimer = 0.72;
      this.pStaminaDelay = 0.55;
      this.spawnText(this.px, this.py - 52, 'WINDED!', '#f59e0b', 'status');
      sound.playWarning();
    } else {
      this.pStaminaDelay = 0.42;
    }
  }

  public triggerDodge() {
    if (this.wheelOpen || this.externalPause || this.outcome !== 'playing' || this.pDodgeCd > 0) return;
    if (this.pExhaustedTimer > 0 || this.pStamina < 20) {
      if (this.pWarnCd <= 0) {
        this.spawnText(
          this.px,
          this.py - 46,
          this.pExhaustedTimer > 0 ? 'WINDED' : 'LOW STAMINA',
          '#f59e0b',
          'status'
        );
        sound.playWarning();
        this.pWarnCd = 0.45;
      }
      return;
    }
    this.spendStamina(20);
    let dx = this.vmx;
    let dy = this.vmy;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;

    if (dx === 0 && dy === 0) {
      dx = this.pFacing;
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    this.pDodgeDx = dx;
    this.pDodgeDy = dy;
    const perks = this.progress.unlockedMasteryPerks ?? [];
    this.pDodgeTimer = this.progress.unlockedRelics.includes('ariadne_thread') ? 0.26 : 0.21;
    this.pDodgeCd = (this.progress.activeOath === 'zelus' ? 0.58 : 0.72) * (perks.includes('swift_cadence') ? 0.70 : 1);
    this.pInvuln = 0.34;
    if (this.progress.unlockedBlessings.includes('hades')) {
      this.pCloakTimer = 0.8;
    }
    if (perks.includes('divine_inversion')) {
      this.gainEnergy(12);
      this.spawnSparks(this.px, this.py - 8, -Math.PI / 2, '#38bdf8', 6, Math.PI * 2, 70, 160);
      this.spawnText(this.px, this.py - 34, '+12 Energy', '#38bdf8', 'status');
    }
    this.spawnBurst(this.px, this.py + 16, '#f3ead8', 7);
    sound.playDodge();
  }

  private getAbilityVfx(id: string): { primary: string; secondary: string; heavy: boolean } {
    switch (id) {
      case 'healing_flask':
      case 'hydra_volley':
        return { primary: '#4ade80', secondary: '#bbf7d0', heavy: id === 'hydra_volley' };
      case 'chain_lightning':
      case 'mirrored_shield':
      case 'metis_draught':
      case 'trojan_decoy':
      case 'winged_dash':
        return {
          primary: '#38bdf8',
          secondary: '#e0f2fe',
          heavy: id === 'chain_lightning' || id === 'winged_dash',
        };
      case 'lion_smash':
      case 'rally_strike':
      case 'boulder_storm':
      case 'fates_trick':
        return { primary: '#f59e0b', secondary: '#fde68a', heavy: true };
      case 'poseidon_wave':
        return { primary: '#2dd4bf', secondary: '#ccfbf1', heavy: true };
      case 'hera_aegis':
        return { primary: '#c084fc', secondary: '#f3e8ff', heavy: false };
      default:
        return { primary: '#facc15', secondary: '#fef08a', heavy: true };
    }
  }

  private getHeroFinisherMeta(): { label: string; primary: string; secondary: string } {
    switch (this.chapter.hero) {
      case 'young_zeus':
      case 'storm_zeus':
      case 'king_zeus':
        return { label: 'Thunder Smite Finish', primary: '#facc15', secondary: '#ffffff' };
      case 'hercules':
        return { label: 'Titanic Cleave', primary: '#f97316', secondary: '#fef08a' };
      case 'perseus':
        return { label: 'Gorgon-Bane Cleave', primary: '#38bdf8', secondary: '#ffffff' };
      case 'theseus':
        return { label: 'Labyrinth Heavy Slash', primary: '#a855f7', secondary: '#f3e8ff' };
      case 'odysseus':
        return { label: 'Trojan Pierce Finisher', primary: '#0ea5e9', secondary: '#f0fdf4' };
      case 'jason':
        return { label: 'Colchian Golden Flurry', primary: '#eab308', secondary: '#ffffff' };
      default:
        return { label: 'Heavy Combo Finisher', primary: '#facc15', secondary: '#ffffff' };
    }
  }

  public useAbility(id: string) {
    if (this.outcome !== 'playing' || this.externalPause) return;
    const def = this.abilities.find((a) => a.id === id);
    if (!def) return;
    if ((this.cooldowns[id] ?? 0) > 0) return;

    const vfx = this.getAbilityVfx(id);

    const perks = this.progress.unlockedMasteryPerks ?? [];
    if (def.isFlask) {
      if (this.pFlasks <= 0 || this.pHp >= this.pMaxHp) return;
      this.pFlasks -= 1;
      let heal = Math.round(this.pMaxHp * 0.34);
      if (perks.includes('ambrosial_vigor')) {
        heal = Math.round(heal * 1.25);
      }
      this.pHp = Math.min(this.pMaxHp, this.pHp + heal);
      this.spawnText(this.px, this.py - 48, `+${heal} HP`, '#4ade80', 'heal');
      this.spawnSkillCastBurst(this.px, this.py - 8, '#4ade80', '#fef08a', 112, 20, 6);
      this.triggerFlash('#4ade80', 0.16);
      sound.playHeal();
    } else {
      let cost = def.energyCost;
      if (perks.includes('divine_inversion')) {
        cost = Math.max(8, Math.round(cost * 0.8));
      }
      if (this.pEnergy < cost) return;
      this.pEnergy -= cost;
      this.executeAbilityEffect(id);
      this.advanceStoryObjective('cast_ability', 1);
    }

    this.castSeq += 1;
    this.burstSeq += 1;
    this.lastCast = {
      seq: this.castSeq,
      id,
      label: def.label,
      color: vfx.primary,
      secondaryColor: vfx.secondary,
      heavy: vfx.heavy,
    };
    this.lastBurst = {
      seq: this.burstSeq,
      kind: 'god_power',
      label: def.label,
      xNorm: this.px / ARENA_W,
      yNorm: this.py / ARENA_H,
      color: vfx.primary,
      secondaryColor: vfx.secondary,
      heavy: vfx.heavy,
    };
    this.cooldowns[id] = def.cooldown * this.cdMult;
    this.wheelOpen = false;
    this.emitSnapshot();
  }

  private executeAbilityEffect(id: string) {
    const alive = this.enemies.filter((e) => e.hp > 0);
    const nearest = alive.sort((a, b) => dist(this.px, this.py, a.x, a.y) - dist(this.px, this.py, b.x, b.y))[0];

    switch (id) {
      case 'staff_pulse':
        this.spawnSkillCastBurst(this.px, this.py - 6, '#facc15', '#fef08a', 200, 32, 13.5);
        this.spawnBurst(this.px, this.py, '#facc15', 22);
        this.triggerFlash('#fde047', 0.24);
        sound.playHit(true);
        this.hitstop = 0.055;
        alive.forEach((e) => {
          if (dist(this.px, this.py, e.x, e.y) < 195 + e.radius) {
            const ang = Math.atan2(e.y - this.py, e.x - this.px);
            this.damageEnemy(e, Math.round(this.baseDamage * 2.0), Math.cos(ang) * 48, Math.sin(ang) * 48, true, {
              isAbility: true,
              hitAngle: ang,
              sparkColor: '#fde047',
              textColor: '#fef08a',
            });
            e.stunTimer = Math.max(e.stunTimer, 0.85);
          }
        });
        break;

      case 'thunderbolt':
      case 'zeus_watch':
        sound.playThunder();
        this.addShake(18, 0, 1);
        this.hitstop = 0.075;
        this.triggerFlash('#fef08a', 0.34);
        this.spawnSkillCastBurst(this.px, this.py - 12, '#facc15', '#ffffff', 105, 16, 0);
        if (nearest) {
          this.spawnLightning(nearest.x, 8, nearest.x, nearest.y - 10, '#facc15');
          this.spawnLightning(nearest.x - 20, 8, nearest.x + 4, nearest.y - 14, '#fef9c3');
          this.spawnLightning(nearest.x + 18, 8, nearest.x - 4, nearest.y - 8, '#38bdf8');
          this.spawnSkillCastBurst(nearest.x, nearest.y - 8, '#facc15', '#ffffff', 152, 34, 0);
          this.damageEnemy(nearest, Math.round(this.baseDamage * 3.1), 0, 0, true, {
            isCrit: true,
            isAbility: true,
            sparkColor: '#fde047',
            textColor: '#fef08a',
          });
          nearest.stunTimer = Math.max(nearest.stunTimer, 0.95);
          nearest.regenTimer = 6;
        }
        break;

      case 'chain_lightning':
        sound.playThunder();
        this.addShake(16);
        this.hitstop = 0.06;
        this.triggerFlash('#38bdf8', 0.3);
        this.spawnSkillCastBurst(this.px, this.py - 12, '#38bdf8', '#e0f2fe', 110, 18, 0);
        let prevX = this.px;
        let prevY = this.py - 20;
        alive.slice(0, 4).forEach((e) => {
          const ang = Math.atan2(e.y - prevY, e.x - prevX);
          this.spawnLightning(prevX, prevY, e.x, e.y - 10, '#38bdf8');
          this.spawnLightning(prevX, prevY + 4, e.x, e.y - 12, '#e0f2fe');
          this.spawnSkillCastBurst(e.x, e.y - 8, '#7dd3fc', '#ffffff', 96, 20, 0);
          this.damageEnemy(e, Math.round(this.baseDamage * 2.6), 0, 0, true, {
            isCrit: true,
            isAbility: true,
            hitAngle: ang,
            sparkColor: '#38bdf8',
            textColor: '#7dd3fc',
          });
          prevX = e.x;
          prevY = e.y - 10;
        });
        break;

      case 'mirrored_shield':
        this.pMirrorTimer = 2.8;
        this.pShield = true;
        sound.playShieldReflect();
        this.spawnSkillCastBurst(this.px, this.py - 8, '#7dd3fc', '#ffffff', 124, 24, 8);
        this.triggerFlash('#7dd3fc', 0.18);
        this.spawnText(this.px, this.py - 50, 'MIRROR READY', '#7dd3fc', 'status');
        break;

      case 'lion_smash':
      case 'rally_strike':
        sound.playHit(true);
        this.addShake(16.5, 0, 1);
        this.hitstop = 0.065;
        this.triggerFlash('#f59e0b', 0.25);
        this.spawnSkillCastBurst(this.px, this.py, '#f59e0b', '#fef08a', 202, 34, 0);
        this.spawnShards(this.px, this.py + 8, '#b45309', 14);
        let slamHit = false;
        alive.forEach((e) => {
          if (dist(this.px, this.py, e.x, e.y) < 180 + e.radius) {
            const ang = Math.atan2(e.y - this.py, e.x - this.px);
            this.damageEnemy(e, Math.round(this.baseDamage * 2.9), Math.cos(ang) * 52, Math.sin(ang) * 52, true, {
              isCrit: true,
              isAbility: true,
              hitAngle: ang,
              sparkColor: '#fbbf24',
              textColor: '#fdba74',
            });
            e.stunTimer = Math.max(e.stunTimer, 1.35);
            slamHit = true;
          }
        });
        if (slamHit && id === 'lion_smash') {
          this.advanceStoryObjective('heavy_finish', 1);
        }
        break;

      case 'hydra_volley':
        sound.playSwing(3);
        this.triggerFlash('#4ade80', 0.2);
        this.spawnSkillCastBurst(this.px, this.py - 10, '#4ade80', '#fef08a', 110, 20, 11);
        alive.slice(0, 3).forEach((e) => {
          const ang = Math.atan2(e.y - this.py, e.x - this.px);
          this.spawnLightning(this.px, this.py - 12, e.x, e.y - 10, '#4ade80');
          this.spawnSkillCastBurst(e.x, e.y - 8, '#4ade80', '#bbf7d0', 84, 18, 0);
          this.damageEnemy(e, Math.round(this.baseDamage * 2.2), 0, 0, true, {
            isAbility: true,
            hitAngle: ang,
            sparkColor: '#4ade80',
            textColor: '#86efac',
          });
          e.poisonTicks = 4;
          e.poisonTimer = 0.8;
          e.regenTimer = 8;
        });
        break;

      case 'ariadne_dash':
        this.spawnSkillCastBurst(this.px, this.py - 8, '#facc15', '#fef08a', 96, 16, 0);
        if (nearest) {
          const ang = Math.atan2(nearest.y - this.py, nearest.x - this.px);
          this.spawnLightning(this.px, this.py, nearest.x, nearest.y, '#facc15');
          this.px = clamp(nearest.x - Math.cos(ang) * 52, PLAY_LEFT, PLAY_RIGHT);
          this.py = clamp(nearest.y - Math.sin(ang) * 52, PLAY_TOP, PLAY_BOTTOM);
          this.pInvuln = 0.45;
          this.addShake(14, Math.cos(ang), Math.sin(ang));
          this.hitstop = 0.055;
          this.triggerFlash('#fde047', 0.22);
          this.spawnSkillCastBurst(nearest.x, nearest.y - 8, '#fde047', '#ffffff', 136, 26, 0);
          this.damageEnemy(nearest, Math.round(this.baseDamage * 2.7), Math.cos(ang) * 28, Math.sin(ang) * 28, true, {
            isCrit: true,
            isAbility: true,
            hitAngle: ang,
            sparkColor: '#fde047',
            textColor: '#fef08a',
          });
          sound.playSwing(3);
        }
        break;

      case 'trojan_decoy':
        sound.playShieldReflect();
        this.hazards.push({ x: this.px, y: this.py, radius: 44, kind: 'decoy', life: 4.5, maxLife: 4.5, tick: 0 });
        this.spawnSkillCastBurst(this.px, this.py, '#38bdf8', '#e0f2fe', 160, 26, 8.5);
        this.triggerFlash('#7dd3fc', 0.18);
        let blindedCount = 0;
        let blindedBoss = false;
        alive.forEach((e) => {
          if (dist(this.px, this.py, e.x, e.y) < 280) {
            e.stunTimer = Math.max(e.stunTimer, 2.2);
            this.spawnSkillCastBurst(e.x, e.y - 10, '#38bdf8', '#ffffff', 68, 10, 0);
            this.spawnText(e.x, e.y - 52, 'BLINDED', '#38bdf8', 'status');
            blindedCount += 1;
            if (e.isBoss) blindedBoss = true;
          }
        });
        if (blindedCount > 0) {
          this.advanceStoryObjective('blind_foe', blindedBoss ? 2 : blindedCount);
        }
        break;

      case 'golden_ward':
        this.pShield = true;
        this.pInvuln = 1.1;
        sound.playShieldReflect();
        this.triggerFlash('#fde047', 0.26);
        this.spawnSkillCastBurst(this.px, this.py - 8, '#fde047', '#ffffff', 220, 34, 13.5);
        alive.forEach((e) => {
          if (dist(this.px, this.py, e.x, e.y) < 210 + e.radius) {
            const ang = Math.atan2(e.y - this.py, e.x - this.px);
            this.damageEnemy(e, Math.round(this.baseDamage * 2.4), 0, 0, true, {
              isAbility: true,
              hitAngle: ang,
              sparkColor: '#fde047',
              textColor: '#fef08a',
            });
          }
        });
        break;

      case 'curetes_clash':
        sound.playShieldReflect();
        this.hitstop = 0.05;
        this.triggerFlash('#facc15', 0.24);
        this.spawnSkillCastBurst(this.px, this.py - 6, '#eab308', '#fef08a', 295, 34, 15);
        alive.forEach((e) => {
          e.stunTimer = Math.max(e.stunTimer, 2.1);
          e.state = 'chase';
          this.spawnText(e.x, e.y - 50, 'STUNNED!', '#facc15', 'status');
        });
        this.telegraphs = [];
        break;

      case 'poseidon_wave':
        sound.playThunder();
        this.triggerFlash('#2dd4bf', 0.25);
        this.spawnSkillCastBurst(this.px, this.py, '#2dd4bf', '#ccfbf1', 270, 36, 14);
        alive.forEach((e) => {
          const ang = Math.atan2(e.y - this.py, e.x - this.px);
          this.damageEnemy(e, Math.round(this.baseDamage * 1.9), Math.cos(ang) * 90, Math.sin(ang) * 90, true, {
            isAbility: true,
            hitAngle: ang,
            sparkColor: '#2dd4bf',
            textColor: '#5eead4',
          });
          e.stunTimer = Math.max(e.stunTimer, 1.0);
        });
        break;

      case 'boulder_storm':
        sound.playThunder();
        this.addShake(18, 0, 1);
        this.hitstop = 0.07;
        this.triggerFlash('#fbbf24', 0.25);
        this.spawnSkillCastBurst(this.px, this.py - 8, '#f59e0b', '#fef08a', 130, 18, 0);
        alive.forEach((e) => {
          this.spawnShards(e.x, e.y, '#94a3b8', 14);
          this.spawnSkillCastBurst(e.x, e.y, '#fbbf24', '#e2e8f0', 110, 20, 0);
          this.damageEnemy(e, Math.round(this.baseDamage * 3.0), 0, 0, true, {
            isCrit: true,
            isAbility: true,
            sparkColor: '#cbd5e1',
            textColor: '#fef08a',
          });
          e.stunTimer = Math.max(e.stunTimer, 1.2);
        });
        break;

      case 'metis_draught':
        this.pHasteTimer = 4.2;
        this.triggerFlash('#38bdf8', 0.18);
        this.spawnSkillCastBurst(this.px, this.py - 8, '#38bdf8', '#e0f2fe', 145, 24, 7.5);
        alive.forEach((e) => (e.stunTimer = Math.max(e.stunTimer, 1.5)));
        this.spawnText(this.px, this.py - 50, 'HASTE!', '#38bdf8', 'status');
        sound.playHeal();
        break;

      case 'hera_aegis':
        this.pShield = true;
        sound.playShieldReflect();
        this.triggerFlash('#c084fc', 0.18);
        this.spawnSkillCastBurst(this.px, this.py - 8, '#c084fc', '#f3e8ff', 136, 24, 8);
        this.spawnText(this.px, this.py - 50, 'AEGIS UP', '#e9d5ff', 'status');
        break;

      case 'fates_trick':
        sound.playHeal();
        this.triggerFlash('#f59e0b', 0.22);
        this.spawnSkillCastBurst(this.px, this.py - 8, '#f59e0b', '#fef08a', 170, 26, 11.5);
        alive.forEach((e) => {
          this.spawnSkillCastBurst(e.x, e.y - 8, '#f59e0b', '#fde68a', 76, 12, 0);
          this.damageEnemy(e, Math.round(this.baseDamage * 2.1), 0, 0, true, {
            isAbility: true,
            sparkColor: '#f59e0b',
            textColor: '#fde68a',
          });
          e.stunTimer = Math.max(e.stunTimer, 2.2);
          this.spawnText(e.x, e.y - 54, 'WEAKENED', '#f59e0b', 'status');
        });
        this.pWeakenedTimer = 0;
        break;

      case 'winged_dash':
        sound.playDodge();
        this.spawnSkillCastBurst(this.px, this.py - 8, '#38bdf8', '#e0f2fe', 100, 16, 0);
        if (nearest) {
          const ang = Math.atan2(nearest.y - this.py, nearest.x - this.px);
          this.addShake(13, Math.cos(ang), Math.sin(ang));
          this.hitstop = 0.05;
          this.triggerFlash('#7dd3fc', 0.22);
          this.spawnLightning(this.px, this.py - 8, nearest.x, nearest.y - 8, '#7dd3fc');
          this.spawnSkillCastBurst(nearest.x, nearest.y - 8, '#38bdf8', '#ffffff', 124, 24, 0);
          this.damageEnemy(nearest, Math.round(this.baseDamage * 2.6), 0, 0, true, {
            isCrit: true,
            isAbility: true,
            hitAngle: ang,
            sparkColor: '#38bdf8',
            textColor: '#7dd3fc',
          });
        }
        break;

      case 'styx_surge':
        this.pHasteTimer = 5.0;
        this.gainEnergy(28);
        this.triggerFlash('#facc15', 0.22);
        this.spawnSkillCastBurst(this.px, this.py - 8, '#facc15', '#ffffff', 160, 28, 10.5);
        this.spawnText(this.px, this.py - 50, 'OATH SURGE!', '#facc15', 'status');
        sound.playHeal();
        break;
    }

    if (this.progress.unlockedRelics.includes('hydra_arrows') && nearest && id !== 'healing_flask') {
      nearest.poisonTicks = Math.max(nearest.poisonTicks, 3);
      nearest.poisonTimer = 0.8;
    }
  }

  private damageEnemy(
    enemy: EnemyEntity,
    amount: number,
    kx: number,
    ky: number,
    bypassArmor = false,
    opts?: {
      isCrit?: boolean;
      isAbility?: boolean;
      isPoison?: boolean;
      hitAngle?: number;
      sparkColor?: string;
      textColor?: string;
    }
  ) {
    if (enemy.hp <= 0) return;
    const dmg = bypassArmor ? amount : Math.max(5, amount);
    const prevHp = enemy.hp;
    enemy.hp = Math.max(0, enemy.hp - dmg);
    this.totalDamageDealt += Math.round(prevHp - enemy.hp);
    enemy.hitFlash = 0.18;
    enemy.x = clamp(enemy.x + kx, PLAY_LEFT, PLAY_RIGHT);
    enemy.y = clamp(enemy.y + ky, PLAY_TOP, PLAY_BOTTOM);

    const isCrit = Boolean(opts?.isCrit || dmg >= this.baseDamage * 1.9);
    const kind: FloatingTextKind = opts?.isPoison
      ? 'poison'
      : isCrit
        ? 'crit'
        : opts?.isAbility
          ? 'ability'
          : 'dmg';
    const textColor = opts?.textColor ?? (kind === 'crit' ? '#fbbf24' : kind === 'poison' ? '#4ade80' : '#fef3c7');
    const label = kind === 'crit' ? `${dmg}!` : `${dmg}`;
    const jitterX = (Math.random() - 0.5) * 28;
    this.spawnText(enemy.x + jitterX, enemy.y - enemy.radius - 16, label, textColor, kind);

    if (opts?.isPoison) {
      this.spawnSparks(enemy.x, enemy.y - 8, -Math.PI / 2, '#4ade80', 5, Math.PI, 40, 120);
    } else {
      const sparkDir = opts?.hitAngle !== undefined ? opts.hitAngle : Math.atan2(enemy.y - this.py, enemy.x - this.px);
      const sparkCol = opts?.sparkColor ?? (isCrit ? '#fbbf24' : '#fde047');
      this.spawnSparks(enemy.x, enemy.y - 10, sparkDir, sparkCol, isCrit ? 14 : 8, 1.35, isCrit ? 130 : 85, isCrit ? 340 : 230);
      this.spawnSparks(enemy.x, enemy.y - 10, sparkDir + Math.PI, '#fffbeb', isCrit ? 5 : 2, 0.9, 70, 170);
      this.spawnImpactStar(
        enemy.x + Math.cos(sparkDir + Math.PI) * 8,
        enemy.y - 10,
        sparkCol,
        isCrit ? 38 : 24
      );
      sound.playHit(dmg > this.baseDamage * 1.35);
    }

    if (enemy.mechanic === 'typhon_phases') {
      const ratio = enemy.hp / enemy.maxHp;
      if (enemy.phase === 1 && ratio <= 0.66) {
        enemy.phase = 2;
        this.pWeakenedTimer = 4.5;
        this.waveBanner = 'Phase II · Sinews Stolen — Stay Mobile!';
        this.waveBannerTimer = 2.8;
        this.addShake(14);
        this.triggerFlash('#a855f7', 0.25);
        sound.playWarning();
      } else if (enemy.phase === 2 && ratio <= 0.34) {
        enemy.phase = 3;
        this.pWeakenedTimer = 0;
        this.pEnergy = this.pMaxEnergy;
        this.waveBanner = 'Phase III · Full Storm Restored!';
        this.waveBannerTimer = 2.8;
        this.addShake(16);
        this.triggerFlash('#fde047', 0.35);
        sound.playThunder();
      }
    }

    if (enemy.hp <= 0) {
      const deathColor = enemy.immortal ? '#38bdf8' : '#facc15';
      this.spawnText(
        enemy.x,
        enemy.y - 44,
        enemy.immortal ? 'BOUND!' : 'DEFEATED!',
        deathColor,
        'status'
      );
      this.spawnBurst(enemy.x, enemy.y, deathColor, 20);
      this.spawnSparks(enemy.x, enemy.y - 8, 0, deathColor, enemy.isBoss ? 38 : 20, Math.PI * 2, 130, 390);
      this.spawnImpactStar(enemy.x, enemy.y - 8, '#fef08a', enemy.isBoss ? 86 : 48);
      this.shockwaves.push({
        x: enemy.x,
        y: enemy.y,
        radius: 14,
        maxRadius: enemy.isBoss ? 190 : 96,
        color: deathColor,
        life: enemy.isBoss ? 0.5 : 0.32,
        maxLife: enemy.isBoss ? 0.5 : 0.32,
      });
      this.hitstop = enemy.isBoss ? 0.11 : 0.045;
      this.addShake(enemy.isBoss ? 18 : 10);
      this.triggerFlash(deathColor, enemy.isBoss ? 0.34 : 0.14);
      // Drop tangible Ambrosia coin on kill!
      const coin = (this.progress.equippedMinorRelics ?? []).includes('styx_coin')
        ? getMinorRelicStats('styx_coin', getMinorRelicRank(this.progress, 'styx_coin'))
        : null;
      if (coin?.killEnergyBonus) {
        this.gainEnergy(coin.killEnergyBonus);
      }
      const isHealDrop = !enemy.isBoss && Math.random() < 0.18;
      const baseAmbrosia = enemy.isBoss ? 18 : 4;
      this.pickups.push({
        x: enemy.x,
        y: enemy.y,
        kind: isHealDrop ? 'heal' : 'ambrosia',
        value: isHealDrop ? 6 : Math.round(baseAmbrosia * (coin?.ambrosiaDropMult ?? 1)),
        life: 16,
      });
    }
  }

  private damagePlayer(amount: number, isHazard = false) {
    if (this.pInvuln > 0 || this.outcome !== 'playing') return;
    if (this.pShield) {
      this.pShield = false;
      this.pInvuln = 0.65;
      sound.playShieldReflect();
      this.addShake(7);
      this.spawnText(this.px, this.py - 48, 'SHIELDED', '#e9d5ff', 'status');
      this.spawnSparks(this.px, this.py - 10, 0, '#c084fc', 16, Math.PI * 2, 95, 250);
      this.spawnImpactStar(this.px, this.py - 10, '#e9d5ff', 42);
      this.shockwaves.push({ x: this.px, y: this.py, radius: 10, maxRadius: 82, color: '#c084fc', life: 0.3, maxLife: 0.3 });
      return;
    }

    let rawAmount = amount;
    const perks = this.progress.unlockedMasteryPerks ?? [];
    if (isHazard && perks.includes('elemental_bastion')) {
      rawAmount = Math.max(2, Math.round(rawAmount * 0.60));
      this.spawnText(this.px, this.py - 32, 'RESISTED', '#38bdf8', 'status');
      this.spawnSparks(this.px, this.py - 8, -Math.PI / 2, '#38bdf8', 6, Math.PI, 60, 140);
    }

    const finalDmg = Math.max(isHazard ? 2 : 4, Math.round(rawAmount * this.dmgTakenMult));
    this.pHp = Math.max(0, this.pHp - finalDmg);
    this.pHitFlash = 0.28;
    this.pInvuln = 0.46;
    this.hitstop = 0.042;
    this.addShake(11);
    this.triggerFlash('#ef4444', 0.24);
    this.spawnSparks(this.px, this.py - 8, -Math.PI / 2, '#f87171', 14, Math.PI * 2, 90, 260);
    this.spawnImpactStar(this.px, this.py - 8, '#fca5a5', 36);
    this.spawnText(this.px + (Math.random() - 0.5) * 16, this.py - 48, `-${finalDmg}`, '#f87171', 'playerDmg');
    sound.playHit(true);

    if (this.pHp <= 0) {
      this.outcome = 'defeat';
      sound.playDefeat();
      this.emitSnapshot();
      this.onFinish('defeat', this.ambrosiaPicked);
    }
  }

  private gainEnergy(amount: number) {
    this.pEnergy = Math.min(this.pMaxEnergy, this.pEnergy + amount);
  }

  private addShake(val: number, dirX = 0, dirY = 0) {
    if (this.reducedMotion || val <= 0) return;
    // Keep camera shake subtle and crisp so combat stays easy to read.
    const scaled = Math.min(5, val * 0.28);
    this.shake = Math.min(5, Math.max(this.shake, scaled));
    this.shakeTrauma = Math.min(0.45, Math.max(this.shakeTrauma + scaled * 0.04, scaled / 12));
    if (dirX !== 0 || dirY !== 0) {
      const len = Math.hypot(dirX, dirY) || 1;
      this.shakeDirX = dirX / len;
      this.shakeDirY = dirY / len;
      this.shakeKick = Math.min(3.2, Math.max(this.shakeKick, scaled * 0.55));
    }
  }

  private triggerFlash(color: string, intensity: number) {
    if (this.reducedMotion) return;
    this.impactFlashColor = color;
    this.impactFlash = Math.max(this.impactFlash, Math.min(0.45, intensity));
  }

  private spawnText(x: number, y: number, text: string, color: string, kind: FloatingTextKind = 'dmg') {
    const isCrit = kind === 'crit';
    const isAbility = kind === 'ability';
    const isStatus = kind === 'status';
    const isHeal = kind === 'heal';
    const isPlayerDmg = kind === 'playerDmg';
    const isPoison = kind === 'poison';

    const spreadX = isHeal || isStatus ? 0 : (Math.random() - 0.5) * (isCrit ? 110 : 72);
    const vy = isCrit ? -150 : isAbility ? -130 : isPlayerDmg ? -125 : isStatus ? -62 : isPoison ? -70 : -112;
    const gravity = isHeal || isStatus ? 18 : isPoison ? 80 : 280;
    const maxLife = isStatus ? 1.1 : isCrit ? 1.0 : isHeal ? 0.95 : 0.78;
    const startScale = isCrit ? 1.85 : isAbility ? 1.55 : isStatus ? 1.4 : isPlayerDmg ? 1.45 : isPoison ? 1.05 : 1.32;

    this.texts.push({
      x,
      y,
      vx: spreadX,
      vy,
      gravity,
      text,
      color,
      strokeColor: '#241a12',
      kind,
      scale: startScale,
      rot: isCrit || isPlayerDmg ? (Math.random() - 0.5) * 0.24 : 0,
      life: maxLife,
      maxLife,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 170;
      const life = 0.28 + Math.random() * 0.3;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 4,
        color,
        life,
        maxLife: life,
        shape: 'dot',
        gravity: 160,
        drag: 3.2,
        rot: 0,
        vRot: 0,
      });
    }
  }

  private spawnSparks(
    x: number,
    y: number,
    dirAngle: number,
    color: string,
    count: number,
    spread: number,
    speedMin: number,
    speedMax: number
  ) {
    for (let i = 0; i < count; i++) {
      const a = dirAngle + (Math.random() - 0.5) * spread;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const life = 0.18 + Math.random() * 0.24;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 1.8 + Math.random() * 2.2,
        length: 9 + Math.random() * 16,
        color,
        life,
        maxLife: life,
        shape: 'spark',
        gravity: 260,
        drag: 4.5,
        rot: a,
        vRot: 0,
      });
    }
  }

  private spawnShards(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 85 + Math.random() * 175;
      const life = 0.36 + Math.random() * 0.32;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 90,
        r: 3.5 + Math.random() * 4,
        color,
        life,
        maxLife: life,
        shape: 'shard',
        gravity: 520,
        drag: 1.8,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
      });
    }
  }

  private spawnImpactStar(x: number, y: number, color: string, maxRadius: number) {
    this.impactStars.push({
      x,
      y,
      radius: maxRadius * 0.35,
      maxRadius,
      color,
      points: 7 + Math.floor(Math.random() * 3),
      rot: Math.random() * Math.PI,
      life: 0.16,
      maxLife: 0.16,
    });
  }

  private spawnStars(x: number, y: number, color: string, count: number, speedMin = 85, speedMax = 260) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const life = 0.32 + Math.random() * 0.28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 5 + Math.random() * 5,
        color,
        life,
        maxLife: life,
        shape: 'star',
        gravity: 90,
        drag: 3.4,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 9,
      });
    }
  }

  private spawnSkillCastBurst(
    x: number,
    y: number,
    primaryColor: string,
    secondaryColor: string,
    maxRadius: number,
    sparkCount: number,
    shakeVal: number
  ) {
    this.shockwaves.push({
      x,
      y,
      radius: 16,
      maxRadius,
      color: primaryColor,
      life: 0.42,
      maxLife: 0.42,
      lineWidth: 7,
    });
    this.shockwaves.push({
      x,
      y,
      radius: 10,
      maxRadius: maxRadius * 0.68,
      color: secondaryColor,
      life: 0.28,
      maxLife: 0.28,
      lineWidth: 3.5,
    });
    this.spawnImpactStar(x, y, secondaryColor, Math.min(76, Math.max(46, maxRadius * 0.38)));
    if (maxRadius >= 110) {
      this.spawnDecal('scorch', x, y + 10, Math.min(68, maxRadius * 0.42), primaryColor, 7.5);
    }
    if (!this.reducedMotion) {
      this.spawnSparks(x, y, 0, primaryColor, sparkCount, Math.PI * 2, 150, 390);
      this.spawnSparks(x, y, 0, secondaryColor, Math.max(8, Math.round(sparkCount * 0.45)), Math.PI * 2, 110, 290);
      this.spawnStars(x, y, secondaryColor, Math.max(6, Math.round(sparkCount * 0.38)), 95, 250);
    } else {
      this.spawnStars(x, y, secondaryColor, 5, 55, 130);
    }
    if (shakeVal > 0) {
      this.addShake(shakeVal);
    }
  }

  private spawnLightning(x1: number, y1: number, x2: number, y2: number, color: string) {
    const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 32,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 20,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.arcs.push({ points: pts, life: 0.24, color });
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (this.externalPause) {
      return;
    }
    this.keys.add(e.code);

    if (e.code === 'Space' || e.code === 'KeyQ' || e.code === 'KeyE') {
      this.toggleWheel();
    } else if (this.wheelOpen && e.code === 'Escape') {
      this.toggleWheel(false);
    } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
      const idx = Number(e.code.replace('Digit', '')) - 1;
      const ab = this.abilities[idx];
      if (ab) this.useAbility(ab.id);
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') {
      this.triggerDodge();
    } else if (e.code === 'KeyJ' || e.code === 'KeyZ') {
      this.triggerBasicAttack();
    } else if (e.code === 'KeyF') {
      this.useAbility('healing_flask');
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private update(dt: number) {
    this.elapsed += dt;
    this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    this.pAttackTimer = Math.max(0, this.pAttackTimer - dt);
    this.pSwingProgress = Math.max(0, this.pSwingProgress - dt * 5);
    this.pComboReset = Math.max(0, this.pComboReset - dt);
    this.pDodgeCd = Math.max(0, this.pDodgeCd - dt);
    this.pInvuln = Math.max(0, this.pInvuln - dt);
    this.pHitFlash = Math.max(0, this.pHitFlash - dt);
    this.pMirrorTimer = Math.max(0, this.pMirrorTimer - dt);
    this.pCloakTimer = Math.max(0, this.pCloakTimer - dt);
    this.pHasteTimer = Math.max(0, this.pHasteTimer - dt);
    this.pWeakenedTimer = Math.max(0, this.pWeakenedTimer - dt);
    this.pWarnCd = Math.max(0, this.pWarnCd - dt);
    this.pExhaustedTimer = Math.max(0, this.pExhaustedTimer - dt);
    if (this.pStaminaDelay > 0) {
      this.pStaminaDelay = Math.max(0, this.pStaminaDelay - dt);
    } else if (this.pStamina < this.pMaxStamina) {
      this.pStamina = Math.min(this.pMaxStamina, this.pStamina + 44 * this.staminaRegenMult * dt);
    }
    this.shake = Math.max(0, this.shake - dt * 28);
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.4);
    this.shakeKick = Math.max(0, this.shakeKick - dt * 42);
    this.impactFlash = Math.max(0, this.impactFlash - dt * 1.9);

    for (const key of Object.keys(this.cooldowns)) {
      this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt);
    }

    this.pSlowed = false;
    for (const hz of this.hazards) {
      if (hz.kind === 'slowtime' && dist(this.px, this.py, hz.x, hz.y) <= hz.radius) {
        this.pSlowed = true;
      }
    }

    if (this.pDodgeTimer > 0) {
      this.pDodgeTimer -= dt;
      this.px += this.pDodgeDx * 470 * dt;
      this.py += this.pDodgeDy * 470 * dt;
      this.afterimages.push({ x: this.px, y: this.py, life: 0.22 });
      // Dodging through clay amphorae or story props triggers them smoothly!
      for (const vase of this.amphorae) {
        if (!vase.broken && dist(this.px, this.py, vase.x, vase.y) < 34) this.breakAmphora(vase);
      }
      for (const prop of this.storyProps) {
        if (!prop.broken && dist(this.px, this.py, prop.x, prop.y) < 38) this.activateStoryProp(prop);
      }
    } else {
      let mx = this.vmx;
      let my = this.vmy;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        mx /= len;
        my /= len;
        if (Math.abs(mx) > 0.1) this.pFacing = mx > 0 ? 1 : -1;
        const speed = 248 * this.speedMult * (this.pHasteTimer > 0 ? 1.25 : 1) * (this.pSlowed ? 0.55 : 1);
        this.px += mx * speed * dt;
        this.py += my * speed * dt;
      }
    }

    this.px = clamp(this.px, PLAY_LEFT, PLAY_RIGHT);
    this.py = clamp(this.py, PLAY_TOP, PLAY_BOTTOM);
    this.gainEnergy(2.8 * dt);

    // Pickup orbs with gentle magnet pull
    for (const pk of this.pickups) {
      pk.life -= dt;
      const d = dist(this.px, this.py, pk.x, pk.y);
      if (d < 95 && d > 1) {
        pk.x += ((this.px - pk.x) / d) * 280 * dt;
        pk.y += ((this.py - pk.y) / d) * 280 * dt;
      }
      if (d < 30) {
        pk.life = 0;
        if (pk.kind === 'ambrosia') {
          this.ambrosiaPicked += pk.value;
          this.spawnText(this.px, this.py - 40, `+${pk.value} Ambrosia`, '#facc15', 'status');
          this.spawnSparks(this.px, this.py - 8, -Math.PI / 2, '#facc15', 7, Math.PI, 50, 140);
          sound.playUiClick();
        } else {
          this.pHp = Math.min(this.pMaxHp, this.pHp + pk.value);
          this.spawnText(this.px, this.py - 40, `+${pk.value} HP`, '#4ade80', 'heal');
          this.spawnSparks(this.px, this.py - 8, -Math.PI / 2, '#4ade80', 8, Math.PI, 50, 140);
          sound.playHeal();
        }
      }
    }
    this.pickups = this.pickups.filter((pk) => pk.life > 0);

    // Update helpful AI allies
    for (const ally of this.allies) {
      ally.swing = Math.max(0, ally.swing - dt * 4);
      ally.attackCd -= dt;
      const target = this.enemies.find((e) => e.hp > 0);
      if (!target) continue;
      const d = dist(ally.x, ally.y, target.x, target.y);
      ally.facing = target.x >= ally.x ? 1 : -1;
      if (d > 68) {
        ally.x += ((target.x - ally.x) / d) * 118 * dt;
        ally.y += ((target.y - ally.y) / d) * 118 * dt;
      } else if (ally.attackCd <= 0) {
        ally.attackCd = 1.6;
        ally.swing = 1;
        this.damageEnemy(target, 12, ally.facing * 12, 0);
      }
    }

    this.updateEnemies(dt);

    for (const tg of this.telegraphs) {
      tg.elapsed += dt;
      if (!tg.resolved && tg.elapsed >= tg.duration) {
        tg.resolved = true;
        tg.onStrike();
      }
    }
    this.telegraphs = this.telegraphs.filter((t) => !t.resolved);

    for (const hz of this.hazards) {
      hz.life -= dt;
      hz.tick -= dt;
      if ((hz.kind === 'poison' || hz.kind === 'fire') && hz.tick <= 0) {
        hz.tick = 0.7;
        if (dist(this.px, this.py, hz.x, hz.y) < hz.radius) this.damagePlayer(9, true);
      }
    }
    this.hazards = this.hazards.filter((h) => h.life > 0);

    this.slashes.forEach((s) => (s.life -= dt));
    this.slashes = this.slashes.filter((s) => s.life > 0);
    this.shockwaves.forEach((w) => {
      w.life -= dt;
      const pct = 1 - w.life / w.maxLife;
      w.radius = 12 + (w.maxRadius - 12) * pct;
    });
    this.shockwaves = this.shockwaves.filter((w) => w.life > 0);
    this.afterimages.forEach((a) => (a.life -= dt));
    this.afterimages = this.afterimages.filter((a) => a.life > 0);
    this.particles.forEach((p) => {
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape === 'spark') {
        p.rot = Math.atan2(p.vy, p.vx);
      } else {
        p.rot += p.vRot * dt;
      }
      p.life -= dt;
    });
    this.particles = this.particles.filter((p) => p.life > 0);
    if (!this.reducedMotion) {
      this.weather.update(dt);
    }
    this.impactStars.forEach((st) => {
      st.life -= dt;
      const pct = 1 - st.life / st.maxLife;
      st.radius = st.maxRadius * (0.35 + 0.65 * Math.sin((pct * Math.PI) / 2));
    });
    this.impactStars = this.impactStars.filter((st) => st.life > 0);
    this.texts.forEach((t) => {
      t.vx *= Math.exp(-3.5 * dt);
      t.vy += t.gravity * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      // Spring-pop settle back to natural scale
      t.scale += (1 - t.scale) * Math.min(1, dt * 15);
      t.life -= dt;
    });
    this.texts = this.texts.filter((t) => t.life > 0);
    this.arcs.forEach((a) => (a.life -= dt));
    this.arcs = this.arcs.filter((a) => a.life > 0);
    this.decals.forEach((d) => (d.life -= dt));
    this.decals = this.decals.filter((d) => d.life > 0);

    // Wave / Victory progression
    if (this.chapter.objective === 'survive') {
      if (this.elapsed >= 18 && !this.surviveWave2Triggered) {
        this.surviveWave2Triggered = true;
        this.wave = 2;
        this.waveBanner = 'Wave II · Titan Sentries Close In!';
        this.chronicleText = 'Cronus bellows for reinforcements as the royal chamber shudders below.';
        this.waveBannerTimer = 3.6;
        this.refreshCourtyardAmphorae(2);
        this.enemies.push(
          this.createEnemy('guard', 'Palace Sentry', 630, 210, 82, 108, 12, 18, false, false, 'scout'),
          this.createEnemy('guard', 'Palace Sentry', 710, 390, 82, 112, 12, 18, false, false, 'scout')
        );
        sound.playWarning();
        const wave2Scene = this.chapter.waves?.[0];
        if (wave2Scene?.interlude && wave2Scene.interlude.length > 0 && !this.shownWaveInterludes.has('survive_wave_2')) {
          this.shownWaveInterludes.add('survive_wave_2');
          this.openStoryInterlude(wave2Scene.interludeTitle ?? 'The Poisoned Goblet', wave2Scene.interlude);
          this.emitSnapshot();
          return;
        }
      }
      if (this.elapsed >= 34 && !this.midDialogueShown && this.chapter.midDialogue && this.chapter.midDialogue.length > 0) {
        this.midDialogueShown = true;
        this.openStoryInterlude(this.chapter.midTitle ?? 'The Siblings Stir', this.chapter.midDialogue);
        this.emitSnapshot();
        return;
      }
      if (this.elapsed >= 40 && !this.surviveWave3Triggered) {
        this.surviveWave3Triggered = true;
        this.wave = 3;
        this.waveBanner = 'Wave III · Final Stand on Othrys!';
        this.chronicleText = 'Hold just a moment longer—Poseidon and Hades are breaking free!';
        this.waveBannerTimer = 3.6;
        this.refreshCourtyardAmphorae(2);
        this.enemies.push(
          this.createEnemy('titan_scout', 'Titan Captain', 670, 235, 120, 114, 15, 21, false, false, 'charger'),
          this.createEnemy('guard', 'Palace Sentry', 725, 385, 86, 112, 13, 18, false, false, 'scout')
        );
        sound.playThunder();
        this.addShake(10);
      }
      const target = this.chapter.surviveSeconds ?? 55;
      if (this.elapsed >= target && this.outcome === 'playing') this.triggerVictory();
    } else if (this.enemies.every((e) => e.hp <= 0) && this.outcome === 'playing') {
      if (this.wave < this.totalWaves) {
        this.spawnWave(this.wave + 1);
      } else {
        this.triggerVictory();
      }
    }
  }

  private updateEnemies(dt: number) {
    const decoy = this.hazards.find((h) => h.kind === 'decoy');
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.hpLag > e.hp) {
        e.hpLag = Math.max(e.hp, e.hpLag - (e.maxHp * 0.55 + (e.hpLag - e.hp) * 3.8) * dt);
      } else {
        e.hpLag = e.hp;
      }
      e.swing = Math.max(0, e.swing - dt * 4);

      if (e.poisonTicks > 0) {
        e.poisonTimer -= dt;
        if (e.poisonTimer <= 0) {
          e.poisonTimer = 0.85;
          e.poisonTicks -= 1;
          this.damageEnemy(e, 14, 0, 0, true, { isPoison: true });
        }
      }

      if (e.mechanic === 'hydra_heads') {
        e.regenTimer -= dt;
        if (e.regenTimer <= 0 && e.hp < e.maxHp * 0.85) {
          e.regenTimer = 6.5;
          e.hp = Math.min(e.maxHp, e.hp + 26);
          this.spawnText(e.x, e.y - 52, '+26 REGEN', '#2dd4bf', 'heal');
        }
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        continue;
      }

      const targetX = decoy ? decoy.x : this.pCloakTimer > 0 ? e.x : this.px;
      const targetY = decoy ? decoy.y : this.pCloakTimer > 0 ? e.y : this.py;
      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 4) e.facing = dx >= 0 ? 1 : -1;

      if (e.state === 'chase') {
        e.attackCd -= dt;
        if (d > e.radius + 44) {
          const speed = e.speed * (e.phase === 3 ? 1.2 : 1);
          e.x += (dx / d) * speed * dt;
          e.y += (dy / d) * speed * dt;
        }
        e.x = clamp(e.x, PLAY_LEFT, PLAY_RIGHT);
        e.y = clamp(e.y, PLAY_TOP, PLAY_BOTTOM);
        if (e.attackCd <= 0 && d < (e.isBoss ? 320 : 145)) {
          this.queueEnemyAttack(e, targetX, targetY);
        }
      } else if (e.state === 'attack') {
        e.stateTimer -= dt;
        if (e.mechanic === 'minotaur_maze' || e.mechanic === 'scout_charge') {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          const hitWall = e.x <= PLAY_LEFT + 6 || e.x >= PLAY_RIGHT - 6 || e.y <= PLAY_TOP + 6 || e.y >= PLAY_BOTTOM - 6;
          e.x = clamp(e.x, PLAY_LEFT, PLAY_RIGHT);
          e.y = clamp(e.y, PLAY_TOP, PLAY_BOTTOM);
          if (hitWall && e.mechanic === 'minotaur_maze') {
            e.stunTimer = 2.4;
            e.state = 'chase';
            e.attackCd = 2.2;
            this.spawnText(e.x, e.y - 54, 'WALL STUN!', '#facc15', 'status');
            this.spawnShards(e.x, e.y, '#a8a29e', 12);
            this.spawnSparks(e.x, e.y - 10, 0, '#facc15', 18, Math.PI * 2, 120, 320);
            this.spawnImpactStar(e.x, e.y - 10, '#fef08a', 54);
            this.addShake(15);
            this.hitstop = 0.06;
            sound.playHit(true);
            this.advanceStoryObjective('wall_stun', 1);
            continue;
          }
          if (dist(this.px, this.py, e.x, e.y) < e.radius + 20) this.damagePlayer(e.damage);
        }
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.attackCd = e.isBoss ? 1.65 : 2.0;
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.attackCd = 1.5;
        }
      }
    }
  }

  private queueEnemyAttack(e: EnemyEntity, tx: number, ty: number) {
    const ang = Math.atan2(ty - e.y, tx - e.x);
    e.state = 'windup';
    e.stateTimer = 0.95;
    sound.playWarning();

    if (e.mechanic === 'medusa_gaze') {
      this.telegraphs.push({
        kind: 'cone',
        x: e.x,
        y: e.y,
        tx,
        ty,
        radius: 250,
        angle: ang,
        spread: 0.42,
        elapsed: 0,
        duration: 1.0,
        color: '#34d399',
        resolved: false,
        isGaze: true,
        onStrike: () => {
          const pAng = Math.atan2(this.py - e.y, this.px - e.x);
          const diff = Math.abs(Math.atan2(Math.sin(pAng - ang), Math.cos(pAng - ang)));
          if (dist(this.px, this.py, e.x, e.y) <= 255 && diff <= 0.46) {
            if (this.pMirrorTimer > 0) {
              sound.playShieldReflect();
              this.spawnLightning(this.px, this.py - 10, e.x, e.y - 10, '#7dd3fc');
              this.spawnText(e.x, e.y - 54, 'GAZE REFLECTED!', '#7dd3fc', 'status');
              this.spawnSparks(this.px, this.py - 8, ang + Math.PI, '#7dd3fc', 22, 1.4, 150, 380);
              this.spawnImpactStar(e.x, e.y - 10, '#7dd3fc', 64);
              this.damageEnemy(e, Math.round(80 * this.reflectMult), 0, 0, true, {
                isCrit: true,
                isAbility: true,
                sparkColor: '#7dd3fc',
                textColor: '#e0f2fe',
              });
              e.stunTimer = 2.4;
              this.hitstop = 0.07;
              this.addShake(15);
              this.triggerFlash('#7dd3fc', 0.28);
              this.advanceStoryObjective('reflect_gaze', 1);
            } else {
              this.damagePlayer(e.damage + 6, true);
              this.spawnText(this.px, this.py - 54, 'STONE GAZE!', '#34d399', 'status');
            }
          }
          e.state = 'chase';
          e.attackCd = 2.1;
        },
      });
      return;
    }

    if (e.mechanic === 'minotaur_maze' || e.mechanic === 'scout_charge') {
      const chargeDist = e.mechanic === 'minotaur_maze' ? 290 : 210;
      const ex = clamp(e.x + Math.cos(ang) * chargeDist, PLAY_LEFT, PLAY_RIGHT);
      const ey = clamp(e.y + Math.sin(ang) * chargeDist, PLAY_TOP, PLAY_BOTTOM);
      this.telegraphs.push({
        kind: 'line',
        x: e.x,
        y: e.y,
        tx: ex,
        ty: ey,
        radius: e.radius + 8,
        angle: ang,
        spread: 0,
        elapsed: 0,
        duration: 0.85,
        color: '#f59e0b',
        resolved: false,
        onStrike: () => {
          e.state = 'attack';
          e.stateTimer = 0.5;
          e.vx = Math.cos(ang) * (e.mechanic === 'minotaur_maze' ? 470 : 370);
          e.vy = Math.sin(ang) * (e.mechanic === 'minotaur_maze' ? 470 : 370);
          e.swing = 1;
        },
      });
      return;
    }

    if (e.mechanic === 'cronus_survive' || e.mechanic === 'cronus_war') {
      this.telegraphs.push({
        kind: 'circle',
        x: this.px,
        y: this.py,
        tx: this.px,
        ty: this.py,
        radius: 86,
        angle: 0,
        spread: 0,
        elapsed: 0,
        duration: 0.9,
        color: '#facc15',
        resolved: false,
        onStrike: () => {
          this.hazards.push({ x: this.px, y: this.py, radius: 84, kind: 'slowtime', life: 4.5, maxLife: 4.5, tick: 0 });
          if (dist(this.px, this.py, e.x, e.y) < 120) this.damagePlayer(e.damage);
          e.state = 'chase';
          e.attackCd = 2.0;
        },
      });
      return;
    }

    if (e.mechanic === 'campe_venom' || e.mechanic === 'hydra_heads') {
      const px = this.px;
      const py = this.py;
      this.telegraphs.push({
        kind: 'circle',
        x: px,
        y: py,
        tx: px,
        ty: py,
        radius: 74,
        angle: 0,
        spread: 0,
        elapsed: 0,
        duration: 0.88,
        color: '#10b981',
        resolved: false,
        onStrike: () => {
          this.hazards.push({ x: px, y: py, radius: 66, kind: 'poison', life: 5.2, maxLife: 5.2, tick: 0.1 });
          if (dist(this.px, this.py, px, py) < 70) this.damagePlayer(e.damage, true);
          e.state = 'chase';
          e.attackCd = 2.0;
        },
      });
      return;
    }

    const sx = e.isBoss ? this.px : e.x + Math.cos(ang) * 28;
    const sy = e.isBoss ? this.py : e.y + Math.sin(ang) * 28;
    const rad = e.isBoss ? 80 : 54;
    this.telegraphs.push({
      kind: 'circle',
      x: sx,
      y: sy,
      tx: sx,
      ty: sy,
      radius: rad,
      angle: 0,
      spread: 0,
      elapsed: 0,
      duration: e.isBoss ? 0.82 : 0.72,
      color: '#ef4444',
      resolved: false,
      onStrike: () => {
        this.shockwaves.push({ x: sx, y: sy, radius: 10, maxRadius: rad, color: '#f97316', life: 0.3, maxLife: 0.3 });
        this.spawnDecal('crater', sx, sy, Math.min(62, rad * 0.74), '#1c1917', 9);
        this.spawnSparks(sx, sy, -Math.PI / 2, '#f97316', e.isBoss ? 18 : 10, Math.PI * 2, 100, 270);
        this.spawnShards(sx, sy, '#b45309', e.isBoss ? 6 : 3);
        this.addShake(e.isBoss ? 8 : 4);
        e.swing = 1;
        if (dist(this.px, this.py, sx, sy) <= rad) this.damagePlayer(e.damage);
        e.state = 'chase';
        e.attackCd = e.isBoss ? 1.8 : 2.0;
      },
    });
  }

  private triggerVictory() {
    this.outcome = 'victory';
    sound.playVictory();
    this.emitSnapshot();
    const hadesRank = devotionRank(this.progress.pantheonDevotion?.hades ?? 0);
    const totalPicked = Math.round(this.ambrosiaPicked * (1 + hadesRank * 0.06));
    const obj = this.chapter.storyObjective;
    const objRes =
      obj && this.objCompleted
        ? { title: obj.title, rewardAmbrosia: obj.rewardAmbrosia }
        : undefined;
    this.onFinish('victory', totalPicked, objRes);
  }

  private emitSnapshot() {
    const boss = this.enemies.find((e) => e.isBoss && e.hp > 0) ?? this.enemies.find((e) => e.hp > 0);
    const surviveTarget = this.chapter.surviveSeconds ?? 0;
    const surviveRemaining = this.chapter.objective === 'survive' ? Math.max(0, surviveTarget - this.elapsed) : 0;

    const aliveCount = this.enemies.filter((e) => e.hp > 0).length;
    const objectiveText =
      this.chapter.objective === 'survive'
        ? `Survive ${Math.ceil(surviveRemaining)}s · Wave ${this.wave}/${this.totalWaves}`
        : boss?.isBoss
          ? `${boss.immortal ? 'Bind' : 'Defeat'} ${boss.name} · Wave ${this.wave}/${this.totalWaves}`
          : this.totalWaves > 1
            ? `Wave ${this.wave}/${this.totalWaves} · ${aliveCount} Left`
            : 'Clear the courtyard';

    this.onSnapshot({
      hp: Math.round(this.pHp),
      maxHp: this.pMaxHp,
      energy: Math.round(this.pEnergy),
      maxEnergy: this.pMaxEnergy,
      stamina: Math.round(this.pStamina),
      maxStamina: this.pMaxStamina,
      exhausted: this.pExhaustedTimer > 0,
      flasks: this.pFlasks,
      maxFlasks: this.pMaxFlasks,
      shieldActive: this.pShield,
      mirrorActive: this.pMirrorTimer > 0,
      cloakActive: this.pCloakTimer > 0,
      bossName: boss?.isBoss ? boss.name : '',
      bossTitle: this.chapter.boss?.title ?? '',
      bossHp: boss?.isBoss ? Math.round(boss.hp) : 0,
      bossMaxHp: boss?.isBoss ? boss.maxHp : 1,
      bossImmortal: Boolean(boss?.immortal),
      bossPhase: boss?.phase ?? 1,
      bossStatus: boss && boss.stunTimer > 0 ? 'STUNNED' : boss && boss.poisonTicks > 0 ? 'POISONED' : '',
      objectiveText,
      surviveRemaining,
      elapsed: this.elapsed,
      enemiesRemaining: aliveCount,
      comboCount: this.pCombo,
      totalComboHits: this.totalComboHits,
      totalDamageDealt: this.totalDamageDealt,
      amphoraeSmashed: this.amphoraeSmashed,
      wave: this.wave,
      totalWaves: this.totalWaves,
      ambrosiaPicked: this.ambrosiaPicked,
      bannerText: this.waveBannerTimer > 0 ? this.waveBanner : '',
      chronicleText: this.waveBannerTimer > 0 ? this.chronicleText : '',
      wheelOpen: this.wheelOpen,
      abilities: this.abilities.map((a) => {
        const remainingCd = this.cooldowns[a.id] ?? 0;
        const usable = a.isFlask
          ? this.pFlasks > 0 && remainingCd <= 0 && this.pHp < this.pMaxHp
          : this.pEnergy >= a.energyCost && remainingCd <= 0;
        return { ...a, remainingCd, usable };
      }),
      outcome: this.outcome,
      hintText: this.hintText,
      heroPosNorm: { x: this.px / ARENA_W, y: this.py / ARENA_H },
      curseLabel: this.chapter.curseLabel,
      bossIntro: this.currentBossIntro,
      storyInterlude: this.currentStoryInterlude,
      lastCast: this.lastCast,
      lastBurst: this.lastBurst,
      storyObjective: this.chapter.storyObjective
        ? {
            title: this.chapter.storyObjective.title,
            shortHint: this.chapter.storyObjective.shortHint,
            progress: this.objProgress,
            target: this.chapter.storyObjective.target,
            completed: this.objCompleted,
            rewardAmbrosia: this.chapter.storyObjective.rewardAmbrosia,
          }
        : null,
    });
  }

  private spawnDecal(
    kind: GroundDecal['kind'],
    x: number,
    y: number,
    radius: number,
    color: string,
    maxLife: number
  ) {
    if (this.decals.length >= 44) {
      this.decals.shift();
    }
    this.decals.push({
      kind,
      x,
      y,
      radius,
      rot: Math.random() * Math.PI * 2,
      life: maxLife,
      maxLife,
      color,
    });
  }

  private render() {
    const ctx = this.ctx;
    ctx.save();
    if (!this.reducedMotion && (this.shakeTrauma > 0.02 || this.shakeKick > 0.2 || this.shake > 0.2)) {
      const mag = Math.min(4.5, this.shake * 0.55 + this.shakeTrauma * this.shakeTrauma * 5);
      const waveX = Math.sin(this.animTime * 46) * mag * 0.28;
      const waveY = Math.cos(this.animTime * 39) * mag * 0.28;
      const ox = (Math.random() - 0.5) * mag * 0.65 + waveX + this.shakeDirX * this.shakeKick;
      const oy = (Math.random() - 0.5) * mag * 0.65 + waveY + this.shakeDirY * this.shakeKick;
      const zoom = 1 + Math.min(0.008, (mag + this.shakeKick) * 0.0012);
      ctx.translate(ARENA_W * 0.5 + ox, ARENA_H * 0.5 + oy);
      ctx.scale(zoom, zoom);
      ctx.translate(-ARENA_W * 0.5, -ARENA_H * 0.5);
    }

    // Illustrated Ancient Greek Sanctuary Arena Background!
    if (this.bgReady && this.bgImage) {
      ctx.drawImage(this.bgImage, 0, 0, ARENA_W, ARENA_H);
      ctx.fillStyle = ARENA_TINTS[this.chapter.theme];
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    } else {
      ctx.fillStyle = '#e7dac2';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    // Dynamic arena ambient lighting (sunbeams, volcanic underglow, or underworld mist)
    const theme = this.chapter.theme;
    const isSunlit =
      theme === 'crete' || theme === 'cyclops_cave' || theme === 'nemea' || theme === 'colchis';
    const isVolcanic =
      theme === 'tartarus' || theme === 'othrys' || theme === 'thessaly' || theme === 'casius';
    const isMystic =
      theme === 'styx' || theme === 'underworld' || theme === 'gorgon' || theme === 'lerna' || theme === 'arima';

    if (isSunlit) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sway = Math.sin(this.animTime * 0.45) * 28;
      for (let i = 0; i < 3; i++) {
        const bx = 180 + i * 310 + sway * (i % 2 === 0 ? 1 : -0.6);
        const beam = ctx.createLinearGradient(bx, 0, bx + 160, ARENA_H * 0.9);
        beam.addColorStop(0, 'rgba(255, 244, 200, 0.14)');
        beam.addColorStop(0.55, 'rgba(254, 226, 130, 0.06)');
        beam.addColorStop(1, 'rgba(254, 226, 130, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(bx - 55, 0);
        ctx.lineTo(bx + 75, 0);
        ctx.lineTo(bx + 250, ARENA_H);
        ctx.lineTo(bx + 60, ARENA_H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (isVolcanic) {
      const pulse = 0.72 + Math.sin(this.animTime * 2.2) * 0.18;
      const glow = ctx.createLinearGradient(0, ARENA_H * 0.62, 0, ARENA_H);
      glow.addColorStop(0, 'rgba(234, 88, 12, 0)');
      glow.addColorStop(1, `rgba(234, 88, 12, ${0.18 * pulse})`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, ARENA_H * 0.62, ARENA_W, ARENA_H * 0.38);
    } else if (isMystic) {
      const drift = Math.sin(this.animTime * 0.6) * 45;
      const mistColor =
        theme === 'styx' || theme === 'underworld'
          ? 'rgba(139, 92, 246, 0.14)'
          : 'rgba(16, 185, 129, 0.14)';
      const mist = ctx.createRadialGradient(
        ARENA_W * 0.5 + drift,
        ARENA_H * 0.96,
        60,
        ARENA_W * 0.5 + drift,
        ARENA_H * 0.96,
        ARENA_W * 0.62
      );
      mist.addColorStop(0, mistColor);
      mist.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, ARENA_H * 0.45, ARENA_W, ARENA_H * 0.55);
    }

    // Persistent battle decals (cracked craters, scorch marks, shattered pottery shards)
    for (const d of this.decals) {
      const alpha = clamp(d.life / Math.min(2.2, d.maxLife), 0, 1);
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.globalAlpha = alpha * (d.kind === 'shards' ? 0.82 : 0.68);
      if (d.kind === 'shards') {
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + 0.3;
          const distR = d.radius * (0.35 + (i % 3) * 0.28);
          const sx = Math.cos(ang) * distR;
          const sy = Math.sin(ang) * distR * 0.55;
          ctx.fillStyle = i % 2 === 0 ? '#b4532a' : '#d97706';
          ctx.strokeStyle = '#241a12';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy - 3);
          ctx.lineTo(sx + 6, sy - 1);
          ctx.lineTo(sx + 2, sy + 5);
          ctx.lineTo(sx - 4, sy + 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (d.kind === 'scorch') {
        const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, d.radius);
        sg.addColorStop(0, 'rgba(15, 10, 6, 0.58)');
        sg.addColorStop(0.55, `${d.color}40`);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.scale(1, 0.58);
        ctx.beginPath();
        ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.scale(1, 0.56);
        const cg = ctx.createRadialGradient(0, 0, 4, 0, 0, d.radius);
        cg.addColorStop(0, 'rgba(18, 12, 8, 0.58)');
        cg.addColorStop(0.7, 'rgba(28, 20, 14, 0.24)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(20, 12, 6, 0.65)';
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * d.radius * 0.18, Math.sin(a) * d.radius * 0.18);
          ctx.lineTo(Math.cos(a + 0.14) * d.radius * 0.58, Math.sin(a + 0.14) * d.radius * 0.58);
          ctx.lineTo(Math.cos(a - 0.08) * d.radius * 0.92, Math.sin(a - 0.08) * d.radius * 0.92);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Authentic Greek red-figure terracotta amphora vases
    for (const v of this.amphorae) {
      if (v.broken) continue;
      ctx.save();
      ctx.translate(v.x, v.y);
      // Soft grounded contact shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(2, 16, 17, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 11.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Twin curved amphora handles
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -13);
      ctx.bezierCurveTo(-17, -14, -17, -1, -9, -1);
      ctx.moveTo(6, -13);
      ctx.bezierCurveTo(17, -14, 17, -1, 9, -1);
      ctx.stroke();
      ctx.strokeStyle = '#a34420';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Vase body with sunlit terracotta gradient
      const bg = ctx.createLinearGradient(-11, -12, 11, 14);
      bg.addColorStop(0, '#dc6d3c');
      bg.addColorStop(0.45, '#b44f26');
      bg.addColorStop(1, '#6f2c14');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 11.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Foot base
      ctx.fillStyle = '#5c2410';
      ctx.beginPath();
      ctx.ellipse(0, 14, 6.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Neck & flared lip
      ctx.fillStyle = '#9c3f22';
      ctx.fillRect(-5, -16, 10, 7);
      ctx.strokeRect(-5, -16, 10, 7);
      ctx.fillStyle = '#c85a2e';
      ctx.beginPath();
      ctx.ellipse(0, -16, 7.5, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Gold Greek meander band
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-10.5, 1);
      ctx.quadraticCurveTo(0, 4, 10.5, 1);
      ctx.stroke();
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-10.5, -2);
      ctx.quadraticCurveTo(0, 1, 10.5, -2);
      ctx.stroke();
      // Crisp sunlit clay highlight
      ctx.fillStyle = 'rgba(255, 240, 200, 0.36)';
      ctx.beginPath();
      ctx.ellipse(-4.5, -3.5, 2.6, 6.5, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Interactive Story Objective Props (distinct glowing silhouettes!)
    for (const p of this.storyProps) {
      if (p.broken) continue;
      const pulse = 0.72 + Math.sin(this.animTime * 4.5 + p.x) * 0.28;
      const ringColor =
        p.kind === 'brazier'
          ? '#f97316'
          : p.kind === 'chain'
            ? '#38bdf8'
            : p.kind === 'egg'
              ? '#10b981'
              : p.kind === 'sigil'
                ? '#c084fc'
                : '#facc15';
      ctx.save();
      ctx.translate(p.x, p.y);
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 17, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pulsing beacon halo
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.ellipse(0, 14, 24 + pulse * 5, 11 + pulse * 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (p.kind === 'shield') {
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, -2, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -2, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, -2, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'chain') {
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(-6, -2, 7, 11, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(6, -6, 7, 11, 0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(-6, -2, 7, 11, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(6, -6, 7, 11, 0.35, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'brazier') {
        ctx.fillStyle = '#57534e';
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-13, 0);
        ctx.lineTo(13, 0);
        ctx.lineTo(8, 12);
        ctx.lineTo(-8, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(-9, -1);
        ctx.quadraticCurveTo(0, -25 - pulse * 5, 9, -1);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(-4, -1);
        ctx.quadraticCurveTo(0, -14 - pulse * 3, 4, -1);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'standard') {
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.lineTo(0, -24);
        ctx.stroke();
        ctx.fillStyle = '#9c3f26';
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.8;
        ctx.fillRect(0, -22, 18, 16);
        ctx.strokeRect(0, -22, 18, 16);
      } else if (p.kind === 'egg') {
        ctx.fillStyle = '#065f46';
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, -2, 12, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(-4, -6, 3, 0, Math.PI * 2);
        ctx.arc(4, 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sigil / Seal diamond
        ctx.fillStyle = '#7e22ce';
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(13, -3);
        ctx.lineTo(0, 12);
        ctx.lineTo(-13, -3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Crisp micro label under objective marker
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(28, 20, 13, 0.85)';
      ctx.fillRect(-26, -34, 52, 14);
      ctx.fillStyle = '#fef3c7';
      ctx.fillText(p.label, 0, -27);
      ctx.restore();
    }

    // Pickups (Radiant Ambrosia diamonds & healing olive nectar orbs)
    for (const pk of this.pickups) {
      const bob = Math.sin(this.animTime * 5.2 + pk.x) * 3.5;
      const isAmbrosia = pk.kind === 'ambrosia';
      const glowColor = isAmbrosia ? 'rgba(250, 204, 21, 0.55)' : 'rgba(52, 211, 153, 0.55)';
      ctx.save();
      ctx.translate(pk.x, pk.y);
      // Ground reflection light pool
      ctx.fillStyle = isAmbrosia ? 'rgba(250, 204, 21, 0.24)' : 'rgba(34, 197, 94, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 12 - bob * 0.4, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(0, bob);
      // Radial halo
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
      halo.addColorStop(0, glowColor);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      if (isAmbrosia) {
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(9, 0);
        ctx.lineTo(0, 11);
        ctx.lineTo(-9, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(4, -1);
        ctx.lineTo(0, 2);
        ctx.lineTo(-3, -1);
        ctx.closePath();
        ctx.fill();
      } else {
        const og = ctx.createRadialGradient(-2, -3, 1, 0, 0, 10);
        og.addColorStop(0, '#a7f3d0');
        og.addColorStop(0.55, '#10b981');
        og.addColorStop(1, '#047857');
        ctx.fillStyle = og;
        ctx.strokeStyle = '#132a1c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Crisp cross emblem inside heal orb
        ctx.fillStyle = '#ecfdf5';
        ctx.fillRect(-1.8, -5, 3.6, 10);
        ctx.fillRect(-5, -1.8, 10, 3.6);
      }
      ctx.restore();
    }

    // Hazard zones
    for (const hz of this.hazards) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, hz.life / 1.2);
      if (hz.kind === 'poison') {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.36)';
        ctx.strokeStyle = '#059669';
      } else if (hz.kind === 'slowtime') {
        ctx.fillStyle = 'rgba(202, 138, 4, 0.25)';
        ctx.strokeStyle = '#ca8a04';
      } else if (hz.kind === 'decoy') {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.3)';
        ctx.strokeStyle = '#0284c7';
      } else {
        ctx.fillStyle = 'rgba(234, 88, 12, 0.35)';
        ctx.strokeStyle = '#ea580c';
      }
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // High-contrast radial-gradient enemy telegraphs
    for (const tg of this.telegraphs) {
      const pct = clamp(tg.elapsed / tg.duration, 0, 1);
      ctx.save();
      if (tg.kind === 'circle') {
        const rg = ctx.createRadialGradient(tg.x, tg.y, 4, tg.x, tg.y, tg.radius);
        rg.addColorStop(0, `rgba(220, 38, 38, ${0.1 + pct * 0.22})`);
        rg.addColorStop(0.75, `rgba(220, 38, 38, ${0.22 + pct * 0.3})`);
        rg.addColorStop(1, `rgba(251, 146, 60, ${0.35 + pct * 0.35})`);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pct > 0.72 ? '#fef08a' : '#f97316';
        ctx.lineWidth = pct > 0.72 ? 3.8 : 2.8;
        ctx.stroke();
        // Expanding inner strike timing ring
        ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + pct * 0.22})`;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius * pct, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      } else if (tg.kind === 'line') {
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(220, 38, 38, ${0.18 + pct * 0.34})`;
        ctx.lineWidth = tg.radius * 2;
        ctx.beginPath();
        ctx.moveTo(tg.x, tg.y);
        ctx.lineTo(tg.tx, tg.ty);
        ctx.stroke();
        ctx.strokeStyle = pct > 0.72 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(251, 146, 60, 0.75)';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -this.animTime * 90;
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (tg.kind === 'cone') {
        const cg = ctx.createRadialGradient(tg.x, tg.y, 12, tg.x, tg.y, tg.radius);
        if (tg.isGaze) {
          cg.addColorStop(0, `rgba(16, 185, 129, ${0.42 + pct * 0.28})`);
          cg.addColorStop(1, `rgba(16, 185, 129, ${0.14 + pct * 0.22})`);
        } else {
          cg.addColorStop(0, `rgba(239, 68, 68, ${0.42 + pct * 0.28})`);
          cg.addColorStop(1, `rgba(251, 146, 60, ${0.14 + pct * 0.22})`);
        }
        ctx.fillStyle = cg;
        ctx.strokeStyle = pct > 0.75 ? '#fef08a' : tg.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tg.x, tg.y);
        ctx.arc(tg.x, tg.y, tg.radius, tg.angle - tg.spread, tg.angle + tg.spread);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Shockwave rings
    for (const w of this.shockwaves) {
      const ratio = clamp(w.life / w.maxLife, 0, 1);
      const lw = w.lineWidth ?? 6;
      ctx.save();
      ctx.globalAlpha = ratio * 0.35;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = lw * 2.3;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = ratio;
      ctx.lineWidth = lw * (0.55 + 0.45 * ratio);
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Dodge afterimages
    for (const img of this.afterimages) {
      drawCharacter(ctx, this.chapter.hero, { x: img.x, y: img.y, facing: this.pFacing, scale: 0.78, alpha: img.life * 1.3 });
    }

    // Depth-sorted entities (Hero, Allies, Enemies)
    const renderables: Array<{ y: number; draw: () => void }> = [];

    for (const ally of this.allies) {
      renderables.push({
        y: ally.y,
        draw: () => {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.ellipse(ally.x, ally.y + 24, 18, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          drawCharacter(ctx, ally.sprite, { x: ally.x, y: ally.y, facing: ally.facing, scale: 0.72, time: this.animTime, swing: ally.swing });
        },
      });
    }

    renderables.push({
      y: this.py,
      draw: () => {
        // Dual-layer grounded contact shadow
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath();
        ctx.ellipse(this.px, this.py + 28, 28, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.beginPath();
        ctx.ellipse(this.px, this.py + 26, 19, 8.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Subtle golden footing ring so hero always pops clearly in hectic battles
        ctx.save();
        ctx.strokeStyle = this.pMirrorTimer > 0 ? '#38bdf8' : this.pShield ? '#c084fc' : 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(this.px, this.py + 26, 25, 10.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (this.pMirrorTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(this.px, this.py, 42, this.animTime * 2, this.animTime * 2 + Math.PI * 1.4);
          ctx.stroke();
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(this.px, this.py, 42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (this.pShield) {
          ctx.save();
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(this.px, this.py, 39, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#f3e8ff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(this.px, this.py, 39, -this.animTime * 2.4, -this.animTime * 2.4 + Math.PI * 1.2);
          ctx.stroke();
          ctx.restore();
        }
        const moving =
          Math.abs(this.vmx) > 0.05 || Math.abs(this.vmy) > 0.05 ||
          this.keys.has('KeyW') || this.keys.has('KeyA') || this.keys.has('KeyS') || this.keys.has('KeyD') ||
          this.keys.has('ArrowUp') || this.keys.has('ArrowDown') || this.keys.has('ArrowLeft') || this.keys.has('ArrowRight');
        drawCharacter(ctx, this.chapter.hero, {
          x: this.px,
          y: this.py,
          facing: this.pFacing,
          scale: 0.8,
          time: this.animTime,
          moving,
          swing: this.pSwingProgress,
          hitFlash: this.pHitFlash > 0 ? this.pHitFlash * 3 : 0,
          alpha: this.pCloakTimer > 0 ? 0.45 : this.pWeakenedTimer > 0 ? 0.75 : 1,
        });
        // Diegetic rounded stamina bar right below the hero when stamina is being spent
        if (this.pStamina < this.pMaxStamina - 1 || this.pExhaustedTimer > 0) {
          const bw = 48;
          const bx = this.px - bw / 2;
          const by = this.py + 31;
          const ratio = Math.max(0, Math.min(1, this.pStamina / this.pMaxStamina));
          ctx.fillStyle = 'rgba(20, 14, 10, 0.86)';
          ctx.beginPath();
          ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, 7, 4);
          ctx.fill();
          ctx.fillStyle = this.pExhaustedTimer > 0 ? '#ef4444' : ratio < 0.25 ? '#f59e0b' : '#22c55e';
          if (ratio > 0.01) {
            ctx.beginPath();
            ctx.roundRect(bx, by, bw * ratio, 4, 2);
            ctx.fill();
          }
        }
      },
    });

    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      renderables.push({
        y: e.y,
        draw: () => {
          // Dual-layer contact shadow
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath();
          ctx.ellipse(e.x, e.y + (e.isBoss ? 32 : 24), e.radius * 1.28, e.radius * 0.54, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.beginPath();
          ctx.ellipse(e.x, e.y + (e.isBoss ? 30 : 22), e.radius * 0.94, e.radius * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
          // Menacing pulsing rune ring beneath bosses
          if (e.isBoss) {
            const bPulse = 0.55 + Math.sin(this.animTime * 4) * 0.25;
            ctx.save();
            ctx.strokeStyle = `rgba(249, 115, 22, ${bPulse})`;
            ctx.lineWidth = 2.8;
            ctx.setLineDash([8, 6]);
            ctx.lineDashOffset = -this.animTime * 28;
            ctx.beginPath();
            ctx.ellipse(e.x, e.y + 30, e.radius * 1.48, e.radius * 0.62, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
          drawCharacter(ctx, e.sprite, {
            x: e.x,
            y: e.y,
            facing: e.facing,
            scale: e.isBoss ? 0.98 : 0.72,
            time: this.animTime,
            moving: e.state === 'chase',
            swing: e.swing,
            hitFlash: e.hitFlash * 4,
            stunned: e.stunTimer > 0,
          });
          // Orbiting golden stun stars above stunned foes
          if (e.stunTimer > 0) {
            for (let i = 0; i < 3; i++) {
              const a = this.animTime * 6 + (i * Math.PI * 2) / 3;
              const sx = e.x + Math.cos(a) * 18;
              const sy = e.y - (e.isBoss ? 56 : 40) + Math.sin(a) * 5;
              ctx.fillStyle = '#fde047';
              ctx.strokeStyle = '#241a12';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          }
          // Beveled enemy health bar with delayed white/gold damage-drain trail
          if (!e.isBoss) {
            const bw = 46;
            const bx = e.x - bw / 2;
            const by = e.y - 48;
            const ratio = clamp(e.hp / e.maxHp, 0, 1);
            const lagRatio = clamp(e.hpLag / e.maxHp, ratio, 1);
            ctx.fillStyle = 'rgba(20, 14, 10, 0.88)';
            ctx.beginPath();
            ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, 7.5, 3);
            ctx.fill();
            if (lagRatio > ratio) {
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.roundRect(bx, by, bw * lagRatio, 4.5, 2);
              ctx.fill();
            }
            if (ratio > 0) {
              ctx.fillStyle = e.poisonTicks > 0 ? '#10b981' : '#dc2626';
              ctx.beginPath();
              ctx.roundRect(bx, by, bw * ratio, 4.5, 2);
              ctx.fill();
              ctx.fillStyle = 'rgba(255,255,255,0.28)';
              ctx.fillRect(bx + 1, by, Math.max(0, bw * ratio - 2), 1.5);
            }
          }
        },
      });
    }

    renderables.sort((a, b) => a.y - b.y);
    renderables.forEach((r) => r.draw());

    // Tapered multi-layer crescent weapon slash arcs
    for (const s of this.slashes) {
      const ratio = clamp(s.life / s.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = ratio;
      const startA = s.angle - 0.92;
      const endA = s.angle + 0.92;
      const outerR = s.radius + 5;
      const innerR = Math.max(8, s.radius - 11 * ratio);
      // Soft outer glow halo
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = ratio * 0.34;
      ctx.lineWidth = 18 * ratio;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, startA + 0.08, endA - 0.08);
      ctx.stroke();
      // Tapered ink-outlined blade crescent
      ctx.globalAlpha = ratio;
      ctx.fillStyle = s.color;
      ctx.strokeStyle = '#1f150e';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(s.x, s.y, outerR, startA, endA);
      ctx.arc(s.x, s.y, innerR, endA, startA, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White-hot leading energy ribbon
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2 * ratio;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(s.x, s.y, outerR - 2.5, startA + 0.25, endA - 0.2);
      ctx.stroke();
      ctx.restore();
    }

    // Lightning bolts
    for (const arc of this.arcs) {
      ctx.save();
      ctx.globalAlpha = arc.life / 0.22;
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      arc.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    // Comic/vector impact starburst flashes
    for (const st of this.impactStars) {
      const alpha = clamp(st.life / st.maxLife, 0, 1);
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.rot);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < st.points * 2; i++) {
        const r = i % 2 === 0 ? st.radius : st.radius * 0.42;
        const a = (i * Math.PI) / st.points;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = st.color;
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 2.4;
      ctx.fill();
      ctx.stroke();
      // White hot inner core
      ctx.scale(0.45, 0.45);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }

    // Particles (elongated sparks, shards, glowing dots)
    for (const p of this.particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.shape === 'spark') {
        const len = (p.length ?? 12) * (0.45 + 0.55 * alpha);
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = p.r * 2 + 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-len * 0.7, 0);
        ctx.lineTo(len * 0.35, 0);
        ctx.stroke();

        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.r * 1.65;
        ctx.beginPath();
        ctx.moveTo(-len * 0.7, 0);
        ctx.lineTo(len * 0.35, 0);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, p.r * 0.65);
        ctx.beginPath();
        ctx.moveTo(-len * 0.15, 0);
        ctx.lineTo(len * 0.35, 0);
        ctx.stroke();
      } else if (p.shape === 'star') {
        const outer = p.r * (0.5 + 0.55 * alpha);
        const inner = outer * 0.34;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? outer : inner;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = 1.4;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, outer * 0.24, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'shard') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-p.r, -p.r * 0.55);
        ctx.lineTo(p.r, -p.r * 0.25);
        ctx.lineTo(p.r * 0.45, p.r * 0.9);
        ctx.lineTo(-p.r * 0.7, p.r * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * (0.45 + 0.55 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (!this.reducedMotion) {
      this.weather.render(ctx, 0.9);
    }

    // Juicy floating combat damage numbers
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const lifeRatio = clamp(t.life / t.maxLife, 0, 1);
      const alpha = lifeRatio < 0.28 ? lifeRatio / 0.28 : 1;
      const baseSize =
        t.kind === 'crit'
          ? 27
          : t.kind === 'ability'
            ? 23
            : t.kind === 'playerDmg'
              ? 22
              : t.kind === 'status'
                ? 17
                : t.kind === 'poison'
                  ? 15
                  : 19;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(t.x, t.y);
      ctx.rotate(t.rot);
      ctx.scale(t.scale, t.scale);
      ctx.font =
        t.kind === 'status'
          ? `800 ${baseSize}px "Cinzel", serif`
          : `900 ${baseSize}px "Plus Jakarta Sans", sans-serif`;
      // Crisp drop shadow for instant readability over bright marble or dark Tartarus
      ctx.fillStyle = 'rgba(20, 12, 6, 0.72)';
      ctx.fillText(t.text, 0, 3);
      ctx.strokeStyle = t.strokeColor;
      ctx.lineWidth = t.kind === 'crit' ? 6 : 5;
      ctx.lineJoin = 'round';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }

    // Subtle cinematic edge vignette + low-HP crimson heartbeat pulse
    const vig = ctx.createRadialGradient(
      ARENA_W * 0.5,
      ARENA_H * 0.5,
      ARENA_W * 0.3,
      ARENA_W * 0.5,
      ARENA_H * 0.5,
      ARENA_W * 0.64
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(12, 8, 5, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);

    if (this.pHp > 0 && this.pHp / this.pMaxHp < 0.28) {
      const lowPulse = 0.22 + Math.sin(this.animTime * 6.5) * 0.1;
      const danger = ctx.createRadialGradient(
        ARENA_W * 0.5,
        ARENA_H * 0.5,
        ARENA_W * 0.24,
        ARENA_W * 0.5,
        ARENA_H * 0.5,
        ARENA_W * 0.62
      );
      danger.addColorStop(0, 'rgba(220, 38, 38, 0)');
      danger.addColorStop(1, `rgba(185, 28, 28, ${lowPulse})`);
      ctx.fillStyle = danger;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    // Subtle screen impact flash overlay for crits, lightning & big abilities
    if (this.impactFlash > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.impactFlash;
      ctx.fillStyle = this.impactFlashColor;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
      ctx.restore();
    }

    if (this.wheelOpen) {
      ctx.fillStyle = 'rgba(22, 16, 10, 0.56)';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    ctx.restore();
  }
}
