import type { CharacterSpriteId } from '../types';

export interface BossIntroMeta {
  epithet: string;
  quote: string;
  heroReplySpeaker: string;
  heroReply: string;
  accentHex: string;
  bannerBg: string;
  source: string;
  legendary?: boolean;
}

const DEFAULT_INTROS: Partial<Record<CharacterSpriteId, BossIntroMeta>> = {
  cronus: {
    epithet: 'King of the Titans',
    quote: 'No son of mine shall take the golden throne I wrested from the sky.',
    heroReplySpeaker: 'Zeus',
    heroReply: 'Release my brothers and sisters, Father — your rule ends here.',
    accentHex: '#f59e0b',
    bannerBg: 'linear-gradient(105deg, rgba(122, 24, 14, 0.96) 0%, rgba(56, 16, 12, 0.94) 100%)',
    source: 'Hesiod, Theogony 453–506',
    legendary: true,
  },
  medusa: {
    epithet: 'The Mortal Gorgon',
    quote: 'Look upon my face, hero, and join the silent stone beneath my feet.',
    heroReplySpeaker: 'Perseus',
    heroReply: 'I look only to Athena’s bronze.',
    accentHex: '#34d399',
    bannerBg: 'linear-gradient(105deg, rgba(6, 78, 59, 0.96) 0%, rgba(12, 42, 36, 0.94) 100%)',
    source: 'Apollodorus, Library 2.4.2–3',
    legendary: true,
  },
  minotaur: {
    epithet: 'Asterion of the Labyrinth',
    quote: 'The dark walls remember every step. No tribute leaves Knossos alive.',
    heroReplySpeaker: 'Theseus',
    heroReply: 'Ariadne’s thread leads home — stand aside, beast.',
    accentHex: '#f97316',
    bannerBg: 'linear-gradient(105deg, rgba(124, 45, 18, 0.96) 0%, rgba(48, 22, 12, 0.94) 100%)',
    source: 'Apollodorus, Epitome 1.9',
    legendary: true,
  },
  typhon: {
    epithet: 'Storm-Born Bane of Olympus',
    quote: 'The sky trembled at my birth — now Olympus itself shall burn!',
    heroReplySpeaker: 'Zeus',
    heroReply: 'Let the heavens answer with thunder.',
    accentHex: '#facc15',
    bannerBg: 'linear-gradient(105deg, rgba(49, 46, 129, 0.96) 0%, rgba(28, 25, 58, 0.94) 100%)',
    source: 'Apollodorus, Library 1.6.3',
    legendary: true,
  },
  hydra: {
    epithet: 'Many-Headed Serpent of Lerna',
    quote: 'Cut one head and two rise in venom from the dark marsh.',
    heroReplySpeaker: 'Hercules',
    heroReply: 'Then I shall finish this by steel and fire.',
    accentHex: '#22c55e',
    bannerBg: 'linear-gradient(105deg, rgba(17, 94, 89, 0.96) 0%, rgba(12, 46, 44, 0.94) 100%)',
    source: 'Apollodorus, Library 2.5.2',
    legendary: true,
  },
  cerberus: {
    epithet: 'Three-Headed Hound of Hades',
    quote: 'None cross the iron gates of the dead without my master’s word.',
    heroReplySpeaker: 'Hercules',
    heroReply: 'Hades grants leave — by bare strength alone I bind you.',
    accentHex: '#a855f7',
    bannerBg: 'linear-gradient(105deg, rgba(88, 28, 135, 0.96) 0%, rgba(36, 16, 54, 0.94) 100%)',
    source: 'Apollodorus, Library 2.5.12',
    legendary: true,
  },
  titan_scout: {
    epithet: 'Tracker of Cronus',
    quote: 'Rhea’s secret ends on this mountain. Yield to Othrys!',
    heroReplySpeaker: 'Young Zeus',
    heroReply: 'Crete will not give me up without a fight.',
    accentHex: '#d97706',
    bannerBg: 'linear-gradient(105deg, rgba(120, 53, 15, 0.95) 0%, rgba(44, 24, 14, 0.94) 100%)',
    source: 'Game Invention · Act 1 Bible',
  },
  campe: {
    epithet: 'Warden of Tartarus',
    quote: 'These chains were forged to outlast the stars. Turn back, young god.',
    heroReplySpeaker: 'Zeus',
    heroReply: 'Give me the keys to the Cyclopes’ vault.',
    accentHex: '#10b981',
    bannerBg: 'linear-gradient(105deg, rgba(6, 78, 59, 0.95) 0%, rgba(28, 25, 23, 0.94) 100%)',
    source: 'Apollodorus, Library 1.2.1',
  },
  echidna: {
    epithet: 'Mother of Monsters',
    quote: 'My brood will outlive your shining throne on Olympus.',
    heroReplySpeaker: 'Zeus',
    heroReply: 'Then I begin by driving you from Arima.',
    accentHex: '#84cc16',
    bannerBg: 'linear-gradient(105deg, rgba(54, 83, 20, 0.95) 0%, rgba(28, 36, 16, 0.94) 100%)',
    source: 'Hesiod, Theogony 295–305',
  },
  nemean_lion: {
    epithet: 'Terror of Nemea',
    quote: 'Iron bends and arrows shatter against the golden hide.',
    heroReplySpeaker: 'Hercules',
    heroReply: 'Then I need no blade — only my hands.',
    accentHex: '#eab308',
    bannerBg: 'linear-gradient(105deg, rgba(146, 64, 14, 0.95) 0%, rgba(48, 26, 10, 0.94) 100%)',
    source: 'Apollodorus, Library 2.5.1',
  },
  polyphemus: {
    epithet: 'Son of Poseidon',
    quote: 'Guests enter my cavern as feast, not friend. Speak your name!',
    heroReplySpeaker: 'Odysseus',
    heroReply: 'Call me Nobody — and mind the burning timber.',
    accentHex: '#38bdf8',
    bannerBg: 'linear-gradient(105deg, rgba(12, 74, 110, 0.95) 0%, rgba(15, 34, 52, 0.94) 100%)',
    source: 'Homer, Odyssey Book 9',
  },
  colchian_dragon: {
    epithet: 'Sleepless Guardian of the Fleece',
    quote: 'The golden ram hangs guarded by eyes that never close.',
    heroReplySpeaker: 'Jason',
    heroReply: 'We sailed the Argo across every sea for this dawn.',
    accentHex: '#facc15',
    bannerBg: 'linear-gradient(105deg, rgba(133, 77, 14, 0.95) 0%, rgba(48, 28, 12, 0.94) 100%)',
    source: 'Apollodorus, Library 1.9.23',
  },
};

export function getBossIntro(
  chapterId: string,
  sprite: CharacterSpriteId,
  name: string,
  title: string
): BossIntroMeta {
  if (sprite === 'cronus' && chapterId === 'thessaly') {
    return {
      epithet: 'Lord of the Ten-Year War',
      quote: 'Ten winters have shattered mountaintops — still the Titans stand unbroken!',
      heroReplySpeaker: 'Zeus',
      heroReply: 'The Hundred-Handers and thunderbolt answer now. Fall to Tartarus!',
      accentHex: '#f59e0b',
      bannerBg: 'linear-gradient(105deg, rgba(122, 24, 14, 0.96) 0%, rgba(42, 18, 14, 0.94) 100%)',
      source: 'Hesiod, Theogony 665–720',
      legendary: true,
    };
  }

  return (
    DEFAULT_INTROS[sprite] ?? {
      epithet: title || 'Legendary Foe',
      quote: `${name} steps forward to bar your path.`,
      heroReplySpeaker: 'Hero',
      heroReply: 'Stand ready!',
      accentHex: '#e5b23c',
      bannerBg: 'linear-gradient(105deg, rgba(122, 45, 25, 0.95) 0%, rgba(36, 26, 18, 0.94) 100%)',
      source: 'Greek Myth',
    }
  );
}
