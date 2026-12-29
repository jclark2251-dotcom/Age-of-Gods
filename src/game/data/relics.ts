export interface RelicCodexEntry {
  id: string;
  name: string;
  epithet: string;
  chapterId: string; // chapter required to unlock
  actLabel: string;
  source: string;
  origin: string;
  effect: string;
  lore: string;
  extendedLore: string;
  tacticalNote: string;
  element: 'storm' | 'divine' | 'earth' | 'fire' | 'water' | 'shadow' | 'gold';
  accent: string;
}

export const RELIC_CODEX_ENTRIES: RelicCodexEntry[] = [
  {
    id: 'thunderbolt',
    name: 'Master Thunderbolt',
    epithet: 'The Lightning of Olympus',
    chapterId: 'act1_ch3',
    actLabel: 'Act I · Chapter III',
    source: 'Hesiod, Theogony 687-712',
    origin: 'Forged in the primordial deep by the Elder Cyclopes (Brontes, Steropes, and Arges) as a token of gratitude to Zeus for their release from Tartarus.',
    effect: '+30% Lightning & Special Charge Speed',
    lore: 'Crackling with divine plasma and unyielding cosmic fury, the Thunderbolt severed the dominion of Cronus and shattered the gates of the underworld.',
    extendedLore: 'When hurled from the heights of Mount Olympus, the master bolt summons rolling thunder across land and sea, striking down Titans with divine precision. In the hands of Hercules and Zeus, it serves as the ultimate arbiter of celestial justice.',
    tacticalNote: 'Equipping this artifact increases Ability Wheel energy gain by 30% when executing consecutive combo strikes.',
    element: 'storm',
    accent: '#fde047',
  },
  {
    id: 'mirrored_shield',
    name: 'Aegis Mirrored Shield',
    epithet: 'Polished Bronze of Athena',
    chapterId: 'act2_ch2',
    actLabel: 'Act II · Chapter II',
    source: 'Apollodorus, Bibliotheca II.4.2',
    origin: 'Polished to an immaculate mirror sheen by Athena and Hephaestus, gifted to Perseus to neutralize the petrifying gaze of Medusa.',
    effect: 'Reflects gaze attacks & stuns attacking foes',
    lore: 'The surface reflects truth without distortion, turning any malignant sorcery or stonifying glare straight back upon the caster.',
    extendedLore: 'Forged from ethereal bronze and lined with Gorgon hide, the shield protects its bearer from psychological dread and magical hypnosis. When raised in combat, it absorbs hostile projectiles and reverberates sonic shockwaves.',
    tacticalNote: 'Particularly lethal against Medusa and subterranean basilisk gaze abilities, instantly triggering a 3-second stun.',
    element: 'divine',
    accent: '#38bdf8',
  },
  {
    id: 'lion_cloak',
    name: 'Nemean Lion Cloak',
    epithet: 'Impenetrable Golden Pelt',
    chapterId: 'act2_ch1',
    actLabel: 'Act II · Chapter I',
    source: 'Theocritus, Idyll 25.150',
    origin: 'Stripped from the invulnerable beast of Nemea whose hide could be pierced by no mortal blade.',
    effect: 'Reduces all incoming damage by 20%',
    lore: 'Woven from celestial golden fur that deflects swords, spears, and fire alike, symbolizing ultimate martial endurance.',
    extendedLore: 'Hercules achieved his first great labor not by steel, but by his own legendary grip when he strangled the beast. Draped over the shoulders, the pelt bestows supernatural resilience and absorbs brute kinetic impacts.',
    tacticalNote: 'Essential for frontline brawling against heavy Titan bosses like Cronus and Typhon.',
    element: 'gold',
    accent: '#eab308',
  },
  {
    id: 'hydra_arrows',
    name: 'Lernaean Hydra Quiver',
    epithet: 'Venom of the Lerna Marsh',
    chapterId: 'act2_ch3',
    actLabel: 'Act II · Chapter III',
    source: 'Sophocles, Trachiniae 570',
    origin: 'Dipped by Hercules in the caustic, immortal blood of the multi-headed Hydra of Lerna.',
    effect: 'Adds lingering poison venom to special strikes',
    lore: 'A single scratch from these poisoned shafts ensures agonizing necrosis that even gods struggle to purge.',
    extendedLore: 'The venom is so virulent that it tainted the very marshlands and rivers of Lerna. Carrying these arrows requires lead-lined quivers to prevent accidental exposure to the wielder.',
    tacticalNote: 'Deals continuous damage-over-time (DOT) to high-HP bosses, draining their vitality even while they block.',
    element: 'fire',
    accent: '#ef4444',
  },
  {
    id: 'ariadne_thread',
    name: 'Ariadne’s Labyrinth Thread',
    epithet: 'The Indelible Clue',
    chapterId: 'act3_ch2',
    actLabel: 'Act III · Chapter II',
    source: 'Ovid, Metamorphoses VIII.172',
    origin: 'Spun by Princess Ariadne of Crete from golden silk to guide Theseus out of the Minotaur’s maze.',
    effect: '+25% Dodge Distance & Hazard Immunity',
    lore: 'Though invisible to mortal eyes in dim corridors, this thread binds fate so that the wanderer never loses their path.',
    extendedLore: 'Possessing the thread grants supreme spatial awareness, allowing the hero to slip past closing gates, labyrinth traps, and swirling vortexes unscathed.',
    tacticalNote: 'Enables instant dodge recovery and immunity to floor hazards in subterranean dungeons.',
    element: 'earth',
    accent: '#a855f7',
  },
  {
    id: 'golden_fleece',
    name: 'The Golden Fleece',
    epithet: 'Pelt of the Chrysomallus',
    chapterId: 'act4_ch3',
    actLabel: 'Act IV · Chapter III',
    source: 'Apollonius of Rhodes, Argonautica IV.1140',
    origin: 'Retrieved by Jason and the Argonauts from the sacred grove of Ares in Colchis, guarded by a sleepless dragon.',
    effect: 'Restores 35% HP when entering phase 2',
    lore: 'Radiating a warm, golden aura of restoration and divine favor, the Fleece heals mortal wounds and renews the spirit.',
    extendedLore: 'Shed by the winged ram Chrysomallus, the fleece represents kingship, prosperity, and the triumph of perseverance across perilous seas.',
    tacticalNote: 'Acts as a secondary life insurance policy during grueling multi-wave boss encounters.',
    element: 'gold',
    accent: '#fbbf24',
  },
  {
    id: 'trident_ocean',
    name: 'Trident of the Deep',
    epithet: 'Scepter of Poseidon',
    chapterId: 'act3_ch3',
    actLabel: 'Act III · Chapter III',
    source: 'Homer, Iliad XIII.17',
    origin: 'Forged alongside the thunderbolt, capable of splitting mountains and whipping tempestuous seas into whirlpools.',
    effect: '+30% Knockback & Wave Splash Damage',
    lore: 'When struck against the seabed or battlefield floor, tidal tremors ripple outward to stagger all surrounding combatants.',
    extendedLore: 'Poseidon wields this massive trident to command earthquakes and ocean squalls. When wielded by champions of Greece, it commands the raw pressure of the abyss.',
    tacticalNote: 'Throws back clustered enemy hordes with towering tidal waves during crowded combat waves.',
    element: 'water',
    accent: '#06b6d4',
  },
];
