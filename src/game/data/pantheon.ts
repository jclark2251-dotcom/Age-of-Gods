import type { AmbientRegion } from '../ambientAudio';
import type { ArenaThemeId, DialogueLine, PantheonDeityId } from '../types';
import type { WeatherPresetId } from '../weather';

export interface PantheonRankTier {
  rank: number;
  threshold: number;
  title: string;
  boonSummary: string;
  loreNote: string;
}

export interface PantheonMythEpisode {
  era: string;
  heading: string;
  summary: string;
}

export interface PantheonDeityProfile {
  id: PantheonDeityId;
  name: string;
  epithet: string;
  domain: string;
  seat: string;
  lineage: string;
  regalia: string;
  sacredAnimal: string;
  sources: string;
  sprite: 'king_zeus' | 'hera' | 'poseidon' | 'hades';
  accent: string;
  bgTone: string;
  weatherPreset: WeatherPresetId;
  weatherTheme: ArenaThemeId;
  ambientRegion: AmbientRegion;
  decreeLine: DialogueLine;
  patronFavor: string;
  combatBoonName: string;
  combatBoonFormula: string;
  overview: string;
  biography: PantheonMythEpisode[];
  chapterIds: string[];
  campaignNotes: string;
  ranks: PantheonRankTier[];
}

export const PANTHEON_DEITIES: PantheonDeityProfile[] = [
  {
    id: 'zeus',
    name: 'Zeus',
    epithet: 'King of Olympus · Cloud-Gatherer',
    domain: 'Sky, Thunder, Oaths & Sovereign Law',
    seat: 'Summit of Mount Olympus',
    lineage: 'Youngest son of Cronus & Rhea',
    regalia: 'Master Thunderbolt, Bronze Aegis & Golden Sceptre',
    sacredAnimal: 'Golden Eagle & Cretan Bull',
    sources: 'Hesiod (Theogony) · Apollodorus (Library)',
    sprite: 'king_zeus',
    accent: '#1e3a8a',
    bgTone: '#164268',
    weatherPreset: 'olympus_storm',
    weatherTheme: 'thessaly',
    ambientRegion: 'olympus',
    decreeLine: {
      speaker: 'King of Olympus',
      title: 'Lord of Sky & Thunder',
      sprite: 'king_zeus',
      text: 'Then let the heavens blaze! Olympus will not fall while I hold the thunderbolt!',
    },
    patronFavor: '+5 bonus Devotion on Sky & Heroic Act victories',
    combatBoonName: 'Thunderer’s Mandate',
    combatBoonFormula: '+3% Attack Damage and +4% Energy Gain per Devotion Rank',
    overview:
      'Hidden on Crete as an infant while the Curetes clashed bronze shields to mask his cries, Zeus grew from a mountain shepherd into the liberator of his siblings and supreme arbiter of Olympus.',
    biography: [
      {
        era: 'Youth on Mount Ida',
        heading: 'The Stone Wrapped in Linen',
        summary:
          'To spare her sixth child from Cronus’s appetite, Rhea gave the Titan a wrapped stone and hid newborn Zeus inside the Dictaean cave on Crete, where the goat Amalthea nourished him beneath watchful Curetes.',
      },
      {
        era: 'The Titanomachy',
        heading: 'Triumph Over Othrys & Tartarus',
        summary:
          'Guided by Metis’s draught, Zeus freed Hestia, Demeter, Hera, Hades, and Poseidon. Descending to Tartarus, he unbound the Cyclopes and Hundred-Handers, receiving the Master Thunderbolt to shatter the Titans on Thessaly.',
      },
      {
        era: 'Aftermath & Sovereignty',
        heading: 'Mount Casius & the Age of Heroes',
        summary:
          'Even after Zeus subdued sky-tall Typhon beneath Mount Etna, he upheld sacred hospitality, guest-right, and river oaths—watching over mortal heroes from Perseus to Hercules.',
      },
    ],
    chapterIds: ['prologue', 'crete', 'othrys', 'styx', 'thessaly', 'arima', 'typhon', 'medusa'],
    campaignNotes:
      'Playable protagonist across all eight chapters of Act I, and divine sire guiding Perseus and Hercules in later ages.',
    ranks: [
      { rank: 1, threshold: 20, title: 'Spark Initiate', boonSummary: '+3% Attack · +4% Energy', loreNote: 'Hearkens to the distant thunder rolling over Mount Ida.' },
      { rank: 2, threshold: 40, title: 'Cloud Votary', boonSummary: '+6% Attack · +8% Energy', loreNote: 'Honoured by the Curetes’ bronze shield-dance.' },
      { rank: 3, threshold: 60, title: 'Storm Champion', boonSummary: '+9% Attack · +12% Energy', loreNote: 'Recognized at the oath-altar of River Styx.' },
      { rank: 4, threshold: 80, title: 'Eagle Herald', boonSummary: '+12% Attack · +16% Energy', loreNote: 'Entrusted with lightning forged in Tartarus.' },
      { rank: 5, threshold: 100, title: 'Exalted of Olympus', boonSummary: '+15% Attack · +20% Energy', loreNote: 'Stands unshaken beside the Master Thunderbolt.' },
    ],
  },
  {
    id: 'hera',
    name: 'Hera',
    epithet: 'Queen of Olympus · White-Armed Sovereign',
    domain: 'Royal Sovereignty, Marriage, Crowns & Heroic Trials',
    seat: 'Golden Throne of Olympus & Argos',
    lineage: 'Daughter of Cronus & Rhea · Sister & Queen of Zeus',
    regalia: 'Golden Diadem, Royal Sceptre & Pomegranate',
    sacredAnimal: 'Peacock, Cuckoo & White Heifer',
    sources: 'Apollodorus (Library) · Homer (Iliad)',
    sprite: 'hera',
    accent: '#6b21a8',
    bgTone: '#4c1d95',
    weatherPreset: 'olympus_storm',
    weatherTheme: 'othrys',
    ambientRegion: 'olympus',
    decreeLine: {
      speaker: 'Hera',
      title: 'Queen of Olympus',
      sprite: 'hera',
      text: 'With such arms, Mount Olympus stands ready to claim its rightful throne. Our forge awaits you above the clouds.',
    },
    patronFavor: '+5 bonus Devotion on Crown & Hercules Labour victories',
    combatBoonName: 'Sovereign Aegis',
    combatBoonFormula: '+10 Max Health and 3% Damage Reduction per Devotion Rank (Starting Shield at Rank III)',
    overview:
      'Firstborn queen among the daughters of Rhea after Hestia and Demeter, Hera embodies unyielding royal order—ferocious toward rivals, yet fiercely protective of oaths, thrones, and the Argonaut Jason.',
    biography: [
      {
        era: 'Captivity & Liberation',
        heading: 'Crown Forged in Defiance',
        summary:
          'Swallowed at birth by Cronus, Hera emerged when Metis’s draught broke the Titan king’s hold. Alongside Zeus and the newly freed Cyclopes, she helped establish the unyielding court atop Mount Olympus.',
      },
      {
        era: 'Trial of Heroes',
        heading: 'The Crucible of Hercules',
        summary:
          'Driven by royal pride, Hera set King Eurystheus over Hercules and hardened the Twelve Labours—testing the hero against the Nemean Lion and Lerna’s Hydra until only true endurance could prevail.',
      },
      {
        era: 'Patron of the Argo',
        heading: 'Guiding Jason to Colchis',
        summary:
          'Where she tested Hercules relentlessly, Hera championed young Jason when he carried an old woman—Hera in disguise—across a swollen river, clearing the path for the Argo to claim the Golden Fleece.',
      },
    ],
    chapterIds: ['othrys', 'tartarus', 'nemea', 'lerna', 'golden_fleece'],
    campaignNotes:
      'Equips Olympus during the Titan War, imposes fierce trials during Hercules’s Labours, and watches over Jason’s Argo.',
    ranks: [
      { rank: 1, threshold: 20, title: 'Hearth Witness', boonSummary: '+10 HP · 3% Armor', loreNote: 'Acknowledges the royal diadem of Olympus.' },
      { rank: 2, threshold: 40, title: 'Temple Custodian', boonSummary: '+20 HP · 6% Armor', loreNote: 'Keeps sacred vows beneath the pillars of Argos.' },
      { rank: 3, threshold: 60, title: 'Diadem Guard', boonSummary: '+30 HP · 9% Armor · Battle Shield', loreNote: 'Granted a starting Royal Aegis at battle outset.' },
      { rank: 4, threshold: 80, title: 'Argo Protector', boonSummary: '+40 HP · 12% Armor · Battle Shield', loreNote: 'Sheltered from storms on the voyage to Colchis.' },
      { rank: 5, threshold: 100, title: 'Exalted of the Queen', boonSummary: '+50 HP · 15% Armor · Battle Shield', loreNote: 'Bears the unbroken favour of Olympus’s throne.' },
    ],
  },
  {
    id: 'poseidon',
    name: 'Poseidon',
    epithet: 'Earth-Shaker · Lord of the Deep',
    domain: 'Oceans, Earthquakes, Tempests & War-Horses',
    seat: 'Crystal Palace beneath the Aegean & Cape Sounion',
    lineage: 'Son of Cronus & Rhea · Brother of Zeus & Hades',
    regalia: 'Three-Pronged Cyclopean Trident & Sea-Chariot',
    sacredAnimal: 'Stallion, Bull & Dolphin',
    sources: 'Apollodorus (Library) · Homer (Odyssey)',
    sprite: 'poseidon',
    accent: '#0f766e',
    bgTone: '#115e59',
    weatherPreset: 'aegean_sunmotes',
    weatherTheme: 'crete',
    ambientRegion: 'crete',
    decreeLine: {
      speaker: 'Poseidon',
      title: 'Earth-Shaker',
      sprite: 'poseidon',
      text: 'We drew lots for the world: the sky fell to Zeus, the sea to me, and the Underworld to Hades—while the Earth and Mount Olympus remained shared by all.',
    },
    patronFavor: '+5 bonus Devotion on Sea, Labyrinth & Thessaly victories',
    combatBoonName: 'Tidal Undertow',
    combatBoonFormula: '+6% Knockback Force and +3% Movement Speed per Devotion Rank',
    overview:
      'Bearing the three-pronged trident forged by the Cyclopes in Tartarus, Poseidon splits mountain valleys in war and commands every breaker from Cretan shores to Ithaca.',
    biography: [
      {
        era: 'Division of the Cosmos',
        heading: 'The Lot of the Salt Seas',
        summary:
          'When the Titans fell across Thessaly, the three brothers cast lots for creation. Poseidon drew the roaring hoary sea, striking rocks with his trident to raise springs, reefs, and trembling coastal cliffs.',
      },
      {
        era: 'Cretan & Aegean Legends',
        heading: 'The Bull & the Labyrinth',
        summary:
          'From the snow-white bull sent to King Minos of Crete—whose broken vow gave rise to the Minotaur—Poseidon’s pride shaped the fate of Knossos until Theseus untangled the stone maze.',
      },
      {
        era: 'The Wrath Against Ithaca',
        heading: 'Polyphemus’s Prayer',
        summary:
          'When cunning Odysseus blinded Poseidon’s Cyclops son Polyphemus to escape the cavern, the Earth-Shaker answered his son’s curse with roaring gales that delayed Ithaca’s king for years.',
      },
    ],
    chapterIds: ['thessaly', 'minotaur', 'cyclops'],
    campaignNotes:
      'Fights beside Zeus on Thessaly, underlies the curse of Knossos’s Labyrinth, and answers Polyphemus against Odysseus.',
    ranks: [
      { rank: 1, threshold: 20, title: 'Harbour Sailor', boonSummary: '+6% Knockback · +3% Speed', loreNote: 'Carries fair Aegean winds across every crossing.' },
      { rank: 2, threshold: 40, title: 'Gale Helmsman', boonSummary: '+12% Knockback · +6% Speed', loreNote: 'Reads reefs and currents past Cape Sounion.' },
      { rank: 3, threshold: 60, title: 'Breaker Knight', boonSummary: '+18% Knockback · +9% Speed', loreNote: 'Strikes with the surge of three-crested waves.' },
      { rank: 4, threshold: 80, title: 'Earth-Shaker’s Chosen', boonSummary: '+24% Knockback · +12% Speed', loreNote: 'Footsteps ring with seismic force across stone.' },
      { rank: 5, threshold: 100, title: 'Exalted of the Trident', boonSummary: '+30% Knockback · +15% Speed', loreNote: 'Moves swift as foam and hits like a tidal wall.' },
    ],
  },
  {
    id: 'hades',
    name: 'Hades',
    epithet: 'Sovereign of the Unseen · Plouton, Giver of Wealth',
    domain: 'The Underworld, Shades, Subterranean Gold & Iron Gates',
    seat: 'House of Hades beyond the River Styx',
    lineage: 'Eldest son of Cronus & Rhea · Brother of Zeus & Poseidon',
    regalia: 'Helm of Invisibility, Two-Pronged Bident & Obsidian Throne',
    sacredAnimal: 'Cerberus (Three-Headed Hound) & Screech Owl',
    sources: 'Apollodorus (Library) · Hesiod (Theogony)',
    sprite: 'hades',
    accent: '#334155',
    bgTone: '#1e293b',
    weatherPreset: 'underworld_embers',
    weatherTheme: 'underworld',
    ambientRegion: 'underworld',
    decreeLine: {
      speaker: 'Hades',
      title: 'Sovereign of the Underworld',
      sprite: 'hades',
      text: 'You kept your word and returned my guardian unharmed. Your labours stand complete, son of Zeus.',
    },
    patronFavor: '+5 bonus Devotion on Tartarus & Underworld victories',
    combatBoonName: 'Chthonic Wealth',
    combatBoonFormula: '-3% Ability Cooldowns and +6% Bonus Ambrosia Collected per Devotion Rank',
    overview:
      'Eldest brother of Zeus yet quietest at counsel, Hades slips unseen beneath his Cyclopean Helm to disarm Titans, guard the iron gates of the dead, and honour mortal courage when oaths are kept.',
    biography: [
      {
        era: 'The Titan War',
        heading: 'Shadows in the Vanguard',
        summary:
          'When Brontes, Steropes, and Arges forged the Helm of Invisibility in Tartarus, Hades crept straight through the Titan lines at Thessaly, stripping shields and spears from stunned warriors before thunder struck.',
      },
      {
        era: 'Lord of the Asphodel Realm',
        heading: 'The Unbreakable Lot',
        summary:
          'Drawing the misty realm beneath the earth, Hades ruled justly without caprice—neither cruel nor swayed by flattery, safeguarding both the souls of mortals and the hidden veins of gold below.',
      },
      {
        era: 'Twelfth Labour',
        heading: 'The Bargain of Cerberus',
        summary:
          'When Hercules descended alive past the iron gates for his final labour, Hades neither barred him nor cheated: he bade the hero subdue Cerberus bare-handed and return the hound unharmed.',
      },
    ],
    chapterIds: ['tartarus', 'styx', 'cerberus'],
    campaignNotes:
      'Leads the descent into Campe’s Tartarus jail, witnesses Styx’s oaths, and tests Hercules’s honour before Cerberus.',
    ranks: [
      { rank: 1, threshold: 20, title: 'Asphodel Pilgrim', boonSummary: '-3% Cooldowns · +6% Ambrosia', loreNote: 'Finds glinting coins and forgotten urns in dark halls.' },
      { rank: 2, threshold: 40, title: 'Gate Keeper', boonSummary: '-6% Cooldowns · +12% Ambrosia', loreNote: 'Walks calmly past the iron thresholds of Erebus.' },
      { rank: 3, threshold: 60, title: 'Shadow Disciple', boonSummary: '-9% Cooldowns · +18% Ambrosia', loreNote: 'Draws swift stealth from the Cyclopean Helm.' },
      { rank: 4, threshold: 80, title: 'Warden of Plouton', boonSummary: '-12% Cooldowns · +24% Ambrosia', loreNote: 'Commands buried wealth and tireless dark speed.' },
      { rank: 5, threshold: 100, title: 'Exalted of the Unseen', boonSummary: '-15% Cooldowns · +30% Ambrosia', loreNote: 'Honoured beside the throne of the Underworld.' },
    ],
  },
];
