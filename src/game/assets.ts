import type { ArenaThemeId, CharacterSpriteId } from './types';

export const ART_ASSETS = {
  heroTemple: '/src/assets/images/hero_olympus_temple_1798194597396.jpg',
  mapGreece: '/src/assets/images/map_ancient_greece_1798194598470.jpg',
  arenaCrete: '/src/assets/images/arena_crete_sanctuary_1798194599267.jpg',
  arenaTartarus: '/src/assets/images/arena_tartarus_forge_1798194599081.jpg',
  arenaLabyrinth: '/src/assets/images/arena_labyrinth_knossos_1798194600410.jpg',
  arenaOthrys: '/src/assets/images/arena_othrys_summit_1798405129358.jpg',
  arenaStyx: '/src/assets/images/arena_styx_underworld_1798405129643.jpg',
  arenaMedusa: '/src/assets/images/arena_medusa_temple_1798405129461.jpg',
  arenaLerna: '/src/assets/images/arena_lerna_marsh_1798405130081.jpg',
  arenaCyclops: '/src/assets/images/arena_cyclops_coast_1798405128737.jpg',
  arenaColchis: '/src/assets/images/arena_colchis_grove_1798405131970.jpg',
} as const;

export const BOSS_SPLASH_ART: Partial<Record<CharacterSpriteId, string>> = {
  cronus: '/src/assets/images/boss_splash_cronus_1798195509521.jpg',
  medusa: '/src/assets/images/boss_splash_medusa_1798195515471.jpg',
  minotaur: '/src/assets/images/boss_splash_minotaur_1798195514504.jpg',
  typhon: '/src/assets/images/boss_splash_typhon_1798195516509.jpg',
  hydra: '/src/assets/images/boss_splash_hydra_1798195516055.jpg',
  cerberus: '/src/assets/images/boss_splash_cerberus_1798195516725.jpg',
};

// All future character portraits should match this 3:4 bold-ink cel-shaded Ancient Greek
// graphic-novel style (waist-up bust facing three-quarter right, warm rim light, obsidian backdrop).
export const CHARACTER_PORTRAIT_ART: Partial<Record<CharacterSpriteId, string>> = {
  gaia: '/src/assets/images/portrait_gaia_1798196521928.jpg',
  young_zeus: '/src/assets/images/portrait_zeus_young_1798196524026.jpg',
  storm_zeus: '/src/assets/images/portrait_zeus_king_1798196525054.jpg',
  king_zeus: '/src/assets/images/portrait_zeus_king_1798196525054.jpg',
  hades: '/src/assets/images/portrait_hades_1798196526829.jpg',
  hercules: '/src/assets/images/portrait_hercules_1798196527030.jpg',
  perseus: '/src/assets/images/portrait_perseus_1798196526088.jpg',
  theseus: '/src/assets/images/portrait_theseus_1798196683901.jpg',
  odysseus: '/src/assets/images/portrait_odysseus_1798196683703.jpg',
  jason: '/src/assets/images/portrait_jason_1798196686757.jpg',
  poseidon: '/src/assets/images/portrait_poseidon_1798196686993.jpg',
  hera: '/src/assets/images/portrait_hera_1798196686882.jpg',
  rhea: '/src/assets/images/portrait_rhea_1798196687732.jpg',
  titan_scout: '/src/assets/images/portrait_titan_scout_1798197221597.jpg',
  campe: '/src/assets/images/portrait_campe_1798197220982.jpg',
  echidna: '/src/assets/images/portrait_echidna_1798197220935.jpg',
  nemean_lion: '/src/assets/images/portrait_nemean_lion_1798197221657.jpg',
  polyphemus: '/src/assets/images/portrait_polyphemus_1798197224137.jpg',
  colchian_dragon: '/src/assets/images/portrait_colchian_dragon_1798197222781.jpg',
  uranus: '/src/assets/images/portrait_uranus_1798197643889.jpg',
  atlas: '/src/assets/images/portrait_atlas_1798197645815.jpg',
  hestia: '/src/assets/images/portrait_hestia_1798197646308.jpg',
  demeter: '/src/assets/images/portrait_demeter_1798197646905.jpg',
  metis: '/src/assets/images/portrait_metis_1798197648180.jpg',
  styx: '/src/assets/images/portrait_styx_1798197647288.jpg',
  cyclops_smith: '/src/assets/images/portrait_cyclops_smith_1798197826344.jpg',
  hundred_hander: '/src/assets/images/portrait_hundred_hander_1798197825055.jpg',
  amalthea: '/src/assets/images/portrait_amalthea_1798197828630.jpg',
  curete: '/src/assets/images/portrait_curete_1798197828789.jpg',
  prometheus: '/src/assets/images/portrait_prometheus_1798197831143.jpg',
  aegipan: '/src/assets/images/portrait_aegipan_1798197829600.jpg',
  fate: '/src/assets/images/portrait_fate_1798198025457.jpg',
  guard: '/src/assets/images/portrait_bronze_guard_1798233635809.jpg',
  shade: '/src/assets/images/portrait_pit_shade_1798233634009.jpg',
  hatchling: '/src/assets/images/portrait_serpent_hatchling_1798233636931.jpg',
};

export interface CharacterArtInfo {
  url: string;
  kind: 'portrait' | 'splash';
  objectPosition: string;
  // Splash images face different directions; portrait images all face three-quarter right
  facesRightByDefault: boolean;
  // Subtle lift for darker-toned artwork (e.g., Cerberus, Minotaur) or edge trim (e.g., Hestia)
  filterClass?: string;
}

const PORTRAIT_TWEAKS: Partial<Record<CharacterSpriteId, { pos?: string; filterClass?: string }>> = {
  hestia: { pos: '50% 20%', filterClass: 'scale-[1.07]' },
};

const SPLASH_FRAMING: Partial<Record<CharacterSpriteId, { pos: string; filterClass?: string }>> = {
  cerberus: { pos: '66% 42%', filterClass: 'brightness-[1.24] contrast-[1.06] saturate-[1.12]' },
  minotaur: { pos: '68% 20%', filterClass: 'brightness-[1.2] contrast-[1.06] saturate-[1.1]' },
  cronus: { pos: '66% 24%' },
  medusa: { pos: '68% 26%' },
  typhon: { pos: '64% 24%' },
  hydra: { pos: '68% 26%' },
};

export function getCharacterArt(sprite: CharacterSpriteId): CharacterArtInfo | null {
  const portrait = CHARACTER_PORTRAIT_ART[sprite];
  if (portrait) {
    const tweak = PORTRAIT_TWEAKS[sprite];
    return {
      url: portrait,
      kind: 'portrait',
      objectPosition: tweak?.pos ?? '50% 18%',
      facesRightByDefault: true,
      filterClass: tweak?.filterClass,
    };
  }
  const splash = BOSS_SPLASH_ART[sprite];
  if (splash) {
    const framing = SPLASH_FRAMING[sprite];
    return {
      url: splash,
      kind: 'splash',
      objectPosition: framing?.pos ?? '68% 24%',
      facesRightByDefault: false,
      filterClass: framing?.filterClass,
    };
  }
  return null;
}

export function getBestiaryArt(sprite: CharacterSpriteId): CharacterArtInfo | null {
  const splash = BOSS_SPLASH_ART[sprite];
  if (splash) {
    const framing = SPLASH_FRAMING[sprite];
    return {
      url: splash,
      kind: 'splash',
      objectPosition: framing?.pos ?? '68% 24%',
      facesRightByDefault: false,
      filterClass: framing?.filterClass,
    };
  }
  return getCharacterArt(sprite);
}

export const STORY_SCENE_ART = {
  chaosCosmos: '/src/assets/images/scene_chaos_cosmos_1798196190969.jpg',
  creteCave: '/src/assets/images/scene_crete_cave_1798196194385.jpg',
  othrysPalace: '/src/assets/images/scene_othrys_palace_1798196193996.jpg',
  tartarusStyx: '/src/assets/images/scene_tartarus_styx_1798196194452.jpg',
  aegeanVoyage: '/src/assets/images/scene_aegean_voyage_1798196195973.jpg',
  swampLabyrinth: '/src/assets/images/scene_swamp_labyrinth_1798196196221.jpg',
} as const;

export interface StorySceneMood {
  moteColor: string;
  haloColor: string;
  mistTint: string;
  scrimTint: string;
  fallbackGradient: string;
  hasLightning?: boolean;
  hasSunrays?: boolean;
  hasStars?: boolean;
  moteKind?: 'ember' | 'mote' | 'spark';
}

export function getStorySceneUrl(chapterId: string): string {
  switch (chapterId) {
    case 'prologue':
      return STORY_SCENE_ART.chaosCosmos;
    case 'crete':
    case 'nemea':
      return STORY_SCENE_ART.creteCave;
    case 'othrys':
    case 'thessaly':
    case 'typhon':
      return STORY_SCENE_ART.othrysPalace;
    case 'tartarus':
    case 'styx':
    case 'arima':
    case 'cerberus':
      return STORY_SCENE_ART.tartarusStyx;
    case 'cyclops':
    case 'golden_fleece':
      return STORY_SCENE_ART.aegeanVoyage;
    case 'medusa':
    case 'lerna':
    case 'minotaur':
      return STORY_SCENE_ART.swampLabyrinth;
    default:
      return ART_ASSETS.heroTemple;
  }
}

export function getStorySceneMood(chapterId: string): StorySceneMood {
  switch (chapterId) {
    case 'prologue':
      return {
        moteColor: 'rgba(253, 230, 138, 0.85)',
        haloColor: 'rgba(217, 175, 86, 0.42)',
        mistTint: 'rgba(42, 34, 88, 0.45)',
        scrimTint: 'rgba(13, 12, 30, 0.34)',
        fallbackGradient: 'radial-gradient(circle at 50% 35%, #2b2460 0%, #121024 65%, #07060f 100%)',
        hasStars: true,
        moteKind: 'spark',
      };
    case 'crete':
    case 'nemea':
      return {
        moteColor: 'rgba(254, 240, 138, 0.82)',
        haloColor: 'rgba(229, 178, 60, 0.42)',
        mistTint: 'rgba(248, 224, 172, 0.2)',
        scrimTint: 'rgba(20, 16, 10, 0.26)',
        fallbackGradient: 'linear-gradient(180deg, #1b4d5a 0%, #3d6b52 55%, #1c140c 100%)',
        hasSunrays: true,
        moteKind: 'mote',
      };
    case 'othrys':
    case 'thessaly':
    case 'typhon':
      return {
        moteColor: 'rgba(251, 146, 60, 0.9)',
        haloColor: 'rgba(234, 88, 12, 0.42)',
        mistTint: 'rgba(124, 45, 18, 0.35)',
        scrimTint: 'rgba(24, 10, 8, 0.32)',
        fallbackGradient: 'linear-gradient(180deg, #4b1d1d 0%, #7c2d12 52%, #180c08 100%)',
        hasLightning: true,
        moteKind: 'ember',
      };
    case 'tartarus':
    case 'styx':
    case 'arima':
    case 'cerberus':
      return {
        moteColor: 'rgba(94, 234, 212, 0.78)',
        haloColor: 'rgba(245, 158, 11, 0.38)',
        mistTint: 'rgba(19, 78, 94, 0.42)',
        scrimTint: 'rgba(10, 14, 22, 0.36)',
        fallbackGradient: 'linear-gradient(180deg, #102a38 0%, #1c192b 58%, #0b090e 100%)',
        moteKind: 'ember',
      };
    case 'cyclops':
    case 'golden_fleece':
      return {
        moteColor: 'rgba(253, 224, 71, 0.85)',
        haloColor: 'rgba(251, 191, 36, 0.44)',
        mistTint: 'rgba(251, 191, 36, 0.2)',
        scrimTint: 'rgba(18, 18, 28, 0.24)',
        fallbackGradient: 'linear-gradient(180deg, #c26d35 0%, #164e63 58%, #0d1a26 100%)',
        hasSunrays: true,
        moteKind: 'mote',
      };
    case 'medusa':
    case 'lerna':
    case 'minotaur':
      return {
        moteColor: 'rgba(110, 231, 183, 0.8)',
        haloColor: 'rgba(16, 185, 129, 0.38)',
        mistTint: 'rgba(6, 78, 59, 0.44)',
        scrimTint: 'rgba(10, 18, 15, 0.34)',
        fallbackGradient: 'linear-gradient(180deg, #14332a 0%, #1e2923 55%, #0c120e 100%)',
        moteKind: 'mote',
      };
    default:
      return {
        moteColor: 'rgba(253, 230, 138, 0.8)',
        haloColor: 'rgba(229, 178, 60, 0.4)',
        mistTint: 'rgba(36, 26, 18, 0.3)',
        scrimTint: 'rgba(20, 13, 7, 0.3)',
        fallbackGradient: 'linear-gradient(180deg, #1b365d 0%, #2a1f16 100%)',
        moteKind: 'mote',
      };
  }
}

export function getArenaBackgroundUrl(theme: ArenaThemeId): string {
  switch (theme) {
    case 'othrys':
    case 'thessaly':
    case 'casius':
      return ART_ASSETS.arenaOthrys;
    case 'styx':
    case 'underworld':
      return ART_ASSETS.arenaStyx;
    case 'gorgon':
      return ART_ASSETS.arenaMedusa;
    case 'lerna':
      return ART_ASSETS.arenaLerna;
    case 'cyclops_cave':
    case 'nemea':
      return ART_ASSETS.arenaCyclops;
    case 'colchis':
    case 'arima':
      return ART_ASSETS.arenaColchis;
    case 'tartarus':
      return ART_ASSETS.arenaTartarus;
    case 'labyrinth':
      return ART_ASSETS.arenaLabyrinth;
    case 'crete':
    default:
      return ART_ASSETS.arenaCrete;
  }
}

