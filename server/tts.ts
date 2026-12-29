import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface VoiceProfile {
  voice: string;
  fallbackVoice: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  style: string;
}

// Module-scope client for Gemini TTS (v1beta required for gemini-3.8-flash-tts).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export const TTS_MODEL = 'gemini-3.8-flash-tts';
const TTS_FALLBACK_MODEL = 'gemini-3.8-flash-lite-tts';
const CACHE_VERSION = 'v3';
const DISK_CACHE_DIR = path.resolve(process.cwd(), '.tts-cache');

try {
  fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
} catch {
  // Ignore if filesystem is read-only; in-memory cache still works.
}

// Fresh, expressive voice casting for every mythological speaker across all six acts.
// Each character combines a distinct prebuilt voice with human, cinematic acting direction
// (natural breath, organic cadence, emotional warmth/edge) so lines never sound flat or robotic.
export const SPEAKER_VOICES: Record<string, VoiceProfile> = {
  // Primordials & Titans
  Gaia: {
    voice: 'Aoede',
    fallbackVoice: 'Kore',
    style: 'Warm, velvety, deeply human narrator and ancient earth mother. Natural storytelling cadence, gentle breaths, intimate gravitas and wonder, never stiff or monotone.',
  },
  Uranus: {
    voice: 'Orus',
    fallbackVoice: 'Charon',
    style: 'Patrician, theatrical, commanding sky king with cold wounded pride and resonant emotion, speaking like a dramatic stage actor.',
  },
  Cronus: {
    voice: 'Algenib',
    fallbackVoice: 'Charon',
    style: 'Gravely, brooding, fierce Titan tyrant with dark charisma, sharp consonants, simmering paranoia, and dynamic rise-and-fall pacing.',
  },
  Rhea: {
    voice: 'Sulafat',
    fallbackVoice: 'Kore',
    style: 'Rich, soulful, fiercely loving mother speaking with raw trembling resolve, natural pauses, and tender urgency.',
  },
  Atlas: {
    voice: 'Iapetus',
    fallbackVoice: 'Fenrir',
    style: 'Deep, grounded, weary yet defiant warrior titan speaking with chesty resonance and natural grit.',
  },
  Prometheus: {
    voice: 'Algieba',
    fallbackVoice: 'Charon',
    style: 'Warm, articulate, quietly passionate visionary speaking conversationally with thoughtful pauses and earnest hope.',
  },
  Metis: {
    voice: 'Callirrhoe',
    fallbackVoice: 'Zephyr',
    style: 'Poised, quick-witted, silk-voiced strategist speaking smoothly with sly warmth and crisp natural phrasing.',
  },
  Styx: {
    voice: 'Vindemiatrix',
    fallbackVoice: 'Kore',
    style: 'Quiet, haunting, magnetic underworld goddess speaking softly and intimately with solemn intensity and clean breath.',
  },
  'The Fates': {
    voice: 'Despina',
    fallbackVoice: 'Kore',
    style: 'Lyrical, knowing, hypnotic storyteller speaking with graceful rhythmic phrasing and a faint mysterious smile.',
  },

  // Zeus & Olympians
  'Young Zeus': {
    voice: 'Achird',
    fallbackVoice: 'Puck',
    style: 'Vibrant, youthful, courageous hero with real human energy, quick breathing, earnest conviction, and lively inflection.',
  },
  'Storm Warrior Zeus': {
    voice: 'Puck',
    fallbackVoice: 'Puck',
    style: 'Fiery, electric, inspiring young commander rallying allies with passionate momentum and punchy natural rhythm.',
  },
  'King of Olympus': {
    voice: 'Rasalgethi',
    fallbackVoice: 'Charon',
    style: 'Noble, resonant, seasoned sovereign speaking with effortless authority, warm humanity, and dramatic theatrical weight.',
  },
  Zeus: {
    voice: 'Rasalgethi',
    fallbackVoice: 'Charon',
    style: 'Noble, resonant, seasoned sovereign speaking with effortless authority, warm humanity, and dramatic theatrical weight.',
  },
  Poseidon: {
    voice: 'Sadachbia',
    fallbackVoice: 'Fenrir',
    style: 'Lively, boisterous, proud sea lord bursting with salt-air energy, bold cadence, and theatrical swagger.',
  },
  Hades: {
    voice: 'Sadaltager',
    fallbackVoice: 'Charon',
    style: 'Cultured, velvety, calm underworld ruler speaking dryly with restrained power, crisp diction, and natural unhurried pauses.',
  },
  Hera: {
    voice: 'Leda',
    fallbackVoice: 'Kore',
    style: 'Sharp, commanding, intensely dramatic queen speaking with poised hauteur, biting clarity, and vivid emotional contrast.',
  },
  Hestia: {
    voice: 'Achernar',
    fallbackVoice: 'Zephyr',
    style: 'Tender, radiant, deeply relieved sister speaking gently with genuine warmth, soft smiles, and natural human sigh.',
  },
  Demeter: {
    voice: 'Laomedeia',
    fallbackVoice: 'Kore',
    style: 'Earthy, expressive, compassionate harvest goddess speaking with grounded warmth and lyrical rhythm.',
  },

  // Cretan Allies & Forges
  Amalthea: {
    voice: 'Gacrux',
    fallbackVoice: 'Zephyr',
    style: 'Gentle, affectionate, weathered woodland caretaker speaking softly with tender nostalgia and natural warmth.',
  },
  'The Curetes': {
    voice: 'Zubenelgenubi',
    fallbackVoice: 'Puck',
    style: 'Energetic, spirited, grinning bronze-clad warrior speaking fast with exuberant battlefield camaraderie.',
  },
  'The Cyclopes': {
    voice: 'Schedar',
    fallbackVoice: 'Fenrir',
    style: 'Hearty, rugged, booming master blacksmith speaking with proud craftsman warmth and gravel in the throat.',
  },
  'Hundred-Handers': {
    voice: 'Umbriel',
    fallbackVoice: 'Charon',
    style: 'Massive, joyful, booming ancient giant speaking with thunderous momentum and fierce eager heart.',
  },
  Aegipan: {
    voice: 'Pulcherrima',
    fallbackVoice: 'Puck',
    style: 'Alert, nimble, expressive scout speaking briskly with urgent conspiratorial energy and lively pitch.',
  },

  // Heroes of the Six Acts
  Perseus: {
    voice: 'Fenrir',
    fallbackVoice: 'Puck',
    style: 'Sincere, agile, resolute young adventurer speaking with clear breath, keen focus, and understated courage.',
  },
  Hercules: {
    voice: 'Alnilam',
    fallbackVoice: 'Fenrir',
    style: 'Warm-hearted, mighty, weary-yet-unbreakable champion speaking with deep natural chest voice and honest humanity.',
  },
  Theseus: {
    voice: 'Zephyr',
    fallbackVoice: 'Puck',
    style: 'Charismatic, heartfelt, brave young prince speaking cleanly with natural urgency, poise, and resolve.',
  },
  Odysseus: {
    voice: 'Charon',
    fallbackVoice: 'Charon',
    style: 'Clever, worldly, wry veteran captain speaking conversationally like a master storyteller sharing a daring scheme.',
  },
  Jason: {
    voice: 'Enceladus',
    fallbackVoice: 'Puck',
    style: 'Passionate, adventurous, inspiring young captain speaking with bright earnest drive and rising excitement.',
  },

  // Legendary Monsters & Foes
  'Titan Scout': {
    voice: 'Orus',
    fallbackVoice: 'Fenrir',
    style: 'Gruff, startled, barked sentry voice snapping with suspicion and gritty urgency.',
  },
  Campe: {
    voice: 'Erinome',
    fallbackVoice: 'Kore',
    style: 'Taunting, wicked, sly prison warden speaking with delicious theatrical venom and sharp mocking turns.',
  },
  Echidna: {
    voice: 'Autonoe',
    fallbackVoice: 'Kore',
    style: 'Velvety, seductive, chillingly amused mother of monsters speaking with slow hypnotic purr and sudden bite.',
  },
  Typhon: {
    voice: 'Algenib',
    fallbackVoice: 'Charon',
    style: 'Colossal, furious, storm-torn titan beast roaring with fierce theatrical intensity and rumbling disdain.',
  },
  Medusa: {
    voice: 'Vindemiatrix',
    fallbackVoice: 'Kore',
    style: 'Tragic, razor-sharp, hauntingly hypnotic gorgon blending bitter heartbreak with cold venom.',
  },
  'Nemean Lion': {
    voice: 'Umbriel',
    fallbackVoice: 'Fenrir',
    style: 'Low, hushed, prowling dramatic narrator describing a lethal beast with tension, grit, and rising dread.',
  },
  'Lernaean Hydra': {
    voice: 'Enceladus',
    fallbackVoice: 'Charon',
    style: 'Dark, ominous, sinister voice dripping with eerie menace and slow coiled tension.',
  },
  Cerberus: {
    voice: 'Iapetus',
    fallbackVoice: 'Fenrir',
    style: 'Deep, stern, rumbling guardian voice heavy with ancient dread and booming echo.',
  },
  'The Minotaur': {
    voice: 'Schedar',
    fallbackVoice: 'Fenrir',
    style: 'Heavy, haunted, furious labyrinth guardian speaking with ragged breath, grief, and brutal menace.',
  },
  Polyphemus: {
    voice: 'Zubenelgenubi',
    fallbackVoice: 'Charon',
    style: 'Huge, booming, volatile cave giant swinging from rough mocking laughter to thunderous rage.',
  },
  'Colchian Dragon': {
    voice: 'Sadaltager',
    fallbackVoice: 'Charon',
    style: 'Ancient, dry, simmering immortal wyrm speaking slowly with chilling calm and scraping low menace.',
  },
};

const SPRITE_DEFAULT_SPEAKERS: Record<string, string> = {
  young_zeus: 'Young Zeus',
  storm_zeus: 'Storm Warrior Zeus',
  king_zeus: 'King of Olympus',
  gaia: 'Gaia',
  uranus: 'Uranus',
  cronus: 'Cronus',
  rhea: 'Rhea',
  atlas: 'Atlas',
  prometheus: 'Prometheus',
  metis: 'Metis',
  styx: 'Styx',
  fate: 'The Fates',
  poseidon: 'Poseidon',
  hades: 'Hades',
  hera: 'Hera',
  hestia: 'Hestia',
  demeter: 'Demeter',
  amalthea: 'Amalthea',
  curete: 'The Curetes',
  cyclops_smith: 'The Cyclopes',
  hundred_hander: 'Hundred-Handers',
  aegipan: 'Aegipan',
  perseus: 'Perseus',
  hercules: 'Hercules',
  theseus: 'Theseus',
  odysseus: 'Odysseus',
  jason: 'Jason',
  titan_scout: 'Titan Scout',
  campe: 'Campe',
  echidna: 'Echidna',
  typhon: 'Typhon',
  medusa: 'Medusa',
  nemean_lion: 'Nemean Lion',
  hydra: 'Lernaean Hydra',
  cerberus: 'Cerberus',
  minotaur: 'The Minotaur',
  polyphemus: 'Polyphemus',
  colchian_dragon: 'Colchian Dragon',
};

const DEFAULT_VOICE: VoiceProfile = {
  voice: 'Aoede',
  fallbackVoice: 'Kore',
  style: 'Warm, expressive, deeply human epic storyteller speaking naturally with crisp diction, gentle breaths, and vivid emotion.',
};

export function resolveVoiceProfile(speaker: string, sprite?: string): VoiceProfile {
  if (SPEAKER_VOICES[speaker]) {
    return SPEAKER_VOICES[speaker];
  }
  if (sprite && SPRITE_DEFAULT_SPEAKERS[sprite]) {
    const mapped = SPEAKER_VOICES[SPRITE_DEFAULT_SPEAKERS[sprite]];
    if (mapped) return mapped;
  }
  return DEFAULT_VOICE;
}

export class TtsQuotaError extends Error {
  readonly code = 'QUOTA_EXHAUSTED';
  readonly status = 429;
  readonly isDaily: boolean;

  constructor(message: string, isDaily: boolean) {
    super(message);
    this.name = 'TtsQuotaError';
    this.isDaily = isDaily;
  }
}

interface CacheEntry {
  buffer: Buffer;
  voiceUsed: string;
}

// Bounded in-memory cache backed by persistent disk cache so clips never burn quota twice.
const MAX_CACHE_ENTRIES = 200;
const audioCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<CacheEntry>>();
const unsupportedVoices = new Set<string>();

// Short circuit window when Gemini reports daily/minute quota exhaustion.
let quotaBlockedUntil = 0;
let quotaBlockedMessage = '';

// Simple FIFO queue to serialize outbound TTS calls and prevent burst 429s.
let queueTail: Promise<unknown> = Promise.resolve();

function hashKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 32);
}

function diskPathForKey(key: string): string {
  return path.join(DISK_CACHE_DIR, `${hashKey(key)}.wav`);
}

function getCached(key: string, fallbackVoice: string): CacheEntry | undefined {
  const hit = audioCache.get(key);
  if (hit) {
    audioCache.delete(key);
    audioCache.set(key, hit);
    return hit;
  }

  try {
    const filePath = diskPathForKey(key);
    if (fs.existsSync(filePath)) {
      const buffer = fs.readFileSync(filePath);
      if (buffer.length > 44) {
        const entry: CacheEntry = { buffer, voiceUsed: fallbackVoice };
        setCached(key, entry, false);
        return entry;
      }
    }
  } catch {
    // Ignore disk read errors and proceed to API.
  }
  return undefined;
}

function setCached(key: string, entry: CacheEntry, persistToDisk = true): void {
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey !== undefined) {
      audioCache.delete(oldestKey);
    }
  }
  audioCache.set(key, entry);

  if (persistToDisk) {
    try {
      fs.writeFileSync(diskPathForKey(key), entry.buffer);
    } catch {
      // Non-fatal if disk cache cannot be written.
    }
  }
}

async function synthesizeWithVoice(
  text: string,
  voice: string,
  style: string,
  model: string = TTS_MODEL
): Promise<Buffer> {
  const interaction = await audioAi.interactions.create({
    model,
    input: [
      {
        type: 'text',
        text,
        annotations: [
          {
            type: 'speech_metadata',
            style,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: 'en-US',
          voice,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('TTS response did not contain audio data.');
  }
  return Buffer.from(audio.data, 'base64');
}

function getErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as { status?: number; code?: number };
  if (typeof e.status === 'number') return e.status;
  if (typeof e.code === 'number') return e.code;
  return undefined;
}

function isDailyQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return msg.includes('per day') || msg.includes('daily') || /retry in \d+h/.test(msg);
}

function isModelUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  const status = getErrorStatus(err);
  return (
    status === 404 ||
    (msg.includes('model') && (msg.includes('not found') || msg.includes('unsupported')))
  );
}

function isVoiceRejectionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  const status = getErrorStatus(err);
  return (
    (status === 400 || msg.includes('invalid') || msg.includes('not found')) &&
    (msg.includes('voice') || msg.includes('speaker') || msg.includes('speech_config'))
  );
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queueTail.then(task, task);
  queueTail = run.catch(() => {});
  return run;
}

export async function generateSpeechWav(
  speaker: string,
  text: string,
  sprite?: string
): Promise<{ buffer: Buffer; voiceUsed: string; cached: boolean }> {
  const cleanText = text.trim();
  const profile = resolveVoiceProfile(speaker, sprite);
  const preferredVoice = unsupportedVoices.has(profile.voice)
    ? profile.fallbackVoice
    : profile.voice;
  const cacheKey = `${CACHE_VERSION}|${TTS_MODEL}|${speaker}|${sprite ?? ''}|${cleanText}`;

  const cached = getCached(cacheKey, preferredVoice);
  if (cached) {
    return { buffer: cached.buffer, voiceUsed: cached.voiceUsed, cached: true };
  }

  // Respect active quota cooldown so we never crash or spam the upstream API.
  if (Date.now() < quotaBlockedUntil) {
    throw new TtsQuotaError(
      quotaBlockedMessage ||
        'Daily voice generation limit reached. Pre-recorded story voices still play offline.',
      true
    );
  }

  let pending = inFlight.get(cacheKey);
  if (!pending) {
    pending = enqueue(async () => {
      if (Date.now() < quotaBlockedUntil) {
        throw new TtsQuotaError(
          quotaBlockedMessage ||
            'Daily voice generation limit reached. Pre-recorded story voices still play offline.',
          true
        );
      }

      let voiceToTry = preferredVoice;
      let modelToTry = TTS_MODEL;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const buffer = await synthesizeWithVoice(cleanText, voiceToTry, profile.style, modelToTry);
          const entry: CacheEntry = { buffer, voiceUsed: voiceToTry };
          setCached(cacheKey, entry, true);
          return entry;
        } catch (err) {
          if (isModelUnavailableError(err) && modelToTry !== TTS_FALLBACK_MODEL) {
            modelToTry = TTS_FALLBACK_MODEL;
            continue;
          }
          if (isVoiceRejectionError(err) && voiceToTry !== profile.fallbackVoice) {
            unsupportedVoices.add(voiceToTry);
            voiceToTry = profile.fallbackVoice;
            continue;
          }

          const status = getErrorStatus(err);
          const rawMsg = err instanceof Error ? err.message : String(err);

          if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('too_many_requests')) {
            const daily = isDailyQuotaError(err);
            if (daily) {
              quotaBlockedUntil = Date.now() + 5 * 60 * 1000;
              quotaBlockedMessage =
                'Daily voice generation limit reached. Pre-recorded story voices still play offline.';
              throw new TtsQuotaError(quotaBlockedMessage, true);
            }
            if (attempt < 2) {
              await new Promise((resolve) => setTimeout(resolve, 1500));
              continue;
            }
            quotaBlockedUntil = Date.now() + 15 * 1000;
            quotaBlockedMessage = 'Voice service is busy right now. Please try again in a moment.';
            throw new TtsQuotaError(quotaBlockedMessage, false);
          }

          const isServerErr = status !== undefined && status >= 500;
          if (isServerErr && attempt < 2) {
            await new Promise((resolve) => setTimeout(resolve, 800));
            continue;
          }
          throw err;
        }
      }
      throw new Error('Speech synthesis failed after retries.');
    });

    inFlight.set(cacheKey, pending);
    // Attach .catch so the derived promise from .finally() never triggers unhandledRejection!
    pending
      .finally(() => {
        inFlight.delete(cacheKey);
      })
      .catch(() => {});
  }

  const entry = await pending;
  return { buffer: entry.buffer, voiceUsed: entry.voiceUsed, cached: false };
}

export function getVoiceErrorResponse(err: unknown): {
  status: number;
  code: string;
  message: string;
} {
  if (err instanceof TtsQuotaError) {
    return {
      status: 429,
      code: err.isDaily ? 'DAILY_QUOTA_EXHAUSTED' : 'RATE_LIMITED',
      message: err.message,
    };
  }

  const status = getErrorStatus(err);
  const rawMessage = err instanceof Error ? err.message : 'Unable to generate character voice.';

  if (status === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      code: 'KEY_ERROR',
      message: 'Voice service key was rejected. Please check Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: isDailyQuotaError(err) ? 'DAILY_QUOTA_EXHAUSTED' : 'RATE_LIMITED',
      message: isDailyQuotaError(err)
        ? 'Daily voice generation limit reached. Pre-recorded story voices still play offline.'
        : 'Voice service quota reached. Please try again in a moment.',
    };
  }
  return {
    status: status && status >= 400 && status < 600 ? status : 502,
    code: 'TTS_ERROR',
    message: 'Could not generate character voice right now.',
  };
}
