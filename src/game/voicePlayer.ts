import { ambient } from './ambientAudio';
import { VOICE_MANIFEST } from './data/voiceManifest';
import type { DialogueLine } from './types';
import {
  getCachedVoice,
  saveCachedVoice,
  type CachedVoiceSource,
} from './voiceCache';

export type VoiceStatus = 'idle' | 'loading' | 'playing' | 'blocked' | 'error';
export type VoiceSource = CachedVoiceSource | 'device';

export interface VoiceCallbacks {
  onStatus: (
    status: VoiceStatus,
    errorMessage?: string,
    meta?: { source?: VoiceSource; notice?: string | null }
  ) => void;
  onEnded?: () => void;
}

interface ResolvedClip {
  url: string;
  source: CachedVoiceSource;
}

const MAX_CLIENT_CACHE = 150;
const QUOTA_STORAGE_KEY = 'aog_tts_quota_cooldown_until';
const clipCache = new Map<string, Promise<ResolvedClip>>();
const upgradeAttempted = new Set<string>();
const inFlightUpgrades = new Set<string>();

let activeAudio: HTMLAudioElement | null = null;
let activeUrl: string | null = null;
let activeRequestId = 0;
let warmupStarted = false;

function readQuotaCooldown(): number {
  try {
    const raw = window.localStorage.getItem(QUOTA_STORAGE_KEY);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

let quotaCooldownUntil = typeof window !== 'undefined' ? readQuotaCooldown() : 0;

function setQuotaCooldown(msFromNow: number): void {
  quotaCooldownUntil = Date.now() + msFromNow;
  try {
    window.localStorage.setItem(QUOTA_STORAGE_KEY, String(quotaCooldownUntil));
  } catch {
    // Ignore storage errors (private mode / quota).
  }
}

function makeKey(line: Pick<DialogueLine, 'speaker' | 'sprite' | 'text'>): string {
  return `${line.speaker}|${line.sprite}|${line.text.trim()}`;
}

function parseManifestKey(key: string): Pick<DialogueLine, 'speaker' | 'sprite' | 'text'> {
  const firstSep = key.indexOf('|');
  const secondSep = key.indexOf('|', firstSep + 1);
  return {
    speaker: key.slice(0, firstSep),
    sprite: key.slice(firstSep + 1, secondSep) as DialogueLine['sprite'],
    text: key.slice(secondSep + 1),
  };
}

function evictOldestIfNeeded(): void {
  if (clipCache.size < MAX_CLIENT_CACHE) return;
  for (const [key, promise] of clipCache.entries()) {
    clipCache.delete(key);
    promise
      .then((clip) => {
        if (clip.url !== activeUrl) {
          URL.revokeObjectURL(clip.url);
        }
      })
      .catch(() => {});
    if (clipCache.size < MAX_CLIENT_CACHE) break;
  }
}

class ClientVoiceError extends Error {
  readonly code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

async function fetchStaticClip(
  key: string,
  line: Pick<DialogueLine, 'speaker' | 'sprite' | 'text'>,
  staticUrl: string
): Promise<ResolvedClip> {
  const res = await fetch(staticUrl, { cache: 'force-cache' });
  if (!res.ok) {
    throw new ClientVoiceError('Could not load saved voice clip.', 'STATIC_ERROR');
  }
  const blob = await res.blob();
  void saveCachedVoice(key, {
    blob,
    speaker: line.speaker,
    sprite: line.sprite,
    source: 'static',
    fallbackMimeType: 'audio/mpeg',
  });
  return {
    url: URL.createObjectURL(blob),
    source: 'static',
  };
}

async function fetchTtsClip(
  key: string,
  line: Pick<DialogueLine, 'speaker' | 'sprite' | 'text'>
): Promise<ResolvedClip> {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      speaker: line.speaker,
      sprite: line.sprite,
      text: line.text,
    }),
  });

  if (!res.ok) {
    let message = 'Could not load character voice.';
    let code: string | undefined;
    try {
      const data = (await res.json()) as { error?: string; code?: string };
      if (data?.error) message = data.error;
      if (data?.code) code = data.code;
    } catch {
      // Ignore parse errors
    }
    throw new ClientVoiceError(message, code);
  }

  const blob = await res.blob();
  await saveCachedVoice(key, {
    blob,
    speaker: line.speaker,
    sprite: line.sprite,
    source: 'gemini',
    fallbackMimeType: 'audio/wav',
  });
  return {
    url: URL.createObjectURL(blob),
    source: 'gemini',
  };
}

// Quietly upgrade an older static clip to the new studio voice in the background
// without delaying playback of the current line.
function queueBackgroundUpgrade(
  key: string,
  line: Pick<DialogueLine, 'speaker' | 'sprite' | 'text'>
): void {
  if (
    Date.now() < quotaCooldownUntil ||
    upgradeAttempted.has(key) ||
    inFlightUpgrades.has(key) ||
    inFlightUpgrades.size >= 1
  ) {
    return;
  }

  upgradeAttempted.add(key);
  inFlightUpgrades.add(key);

  fetchTtsClip(key, line)
    .then((upgraded) => {
      // Promote upgraded clip into the in-memory cache so the next play uses it instantaneously.
      clipCache.set(key, Promise.resolve(upgraded));
    })
    .catch((err) => {
      if (err instanceof ClientVoiceError) {
        if (err.code === 'DAILY_QUOTA_EXHAUSTED') {
          setQuotaCooldown(30 * 60 * 1000);
        } else if (err.code === 'RATE_LIMITED') {
          setQuotaCooldown(60 * 1000);
        }
      }
    })
    .finally(() => {
      inFlightUpgrades.delete(key);
    });
}

function resolveClip(
  line: Pick<DialogueLine, 'speaker' | 'sprite' | 'text'>,
  staticUrl: string | undefined
): Promise<ResolvedClip> {
  const key = makeKey(line);
  const isUpgradedStatic = Boolean(staticUrl && staticUrl.includes('?v=2'));
  const existing = clipCache.get(key);
  if (existing) {
    clipCache.delete(key);
    clipCache.set(key, existing);
    return existing;
  }

  evictOldestIfNeeded();

  const promise = (async (): Promise<ResolvedClip> => {
    // 1. Check persistent IndexedDB cache first for instant offline playback.
    const persisted = await getCachedVoice(key);
    if (persisted) {
      if (persisted.source === 'static' && !isUpgradedStatic) {
        queueBackgroundUpgrade(key, line);
      }
      return {
        url: URL.createObjectURL(persisted.blob),
        source: persisted.source,
      };
    }

    // 2. If a static MP3 exists, play it IMMEDIATELY (zero wait on /api/tts!)
    //    and upgrade un-upgraded clips silently in the background when quota allows.
    if (staticUrl) {
      const clip = await fetchStaticClip(key, line, staticUrl);
      if (!isUpgradedStatic) {
        queueBackgroundUpgrade(key, line);
      }
      return clip;
    }

    // 3. Dynamic line with no static MP3: respect quota cooldown before hitting /api/tts.
    if (Date.now() < quotaCooldownUntil) {
      throw new ClientVoiceError(
        'Daily voice generation limit reached. Pre-recorded story voices still play offline.',
        'DAILY_QUOTA_EXHAUSTED'
      );
    }

    // 4. Generate via server TTS and save permanently in IndexedDB.
    try {
      return await fetchTtsClip(key, line);
    } catch (err) {
      if (err instanceof ClientVoiceError) {
        if (err.code === 'DAILY_QUOTA_EXHAUSTED') {
          setQuotaCooldown(30 * 60 * 1000);
        } else if (err.code === 'RATE_LIMITED') {
          setQuotaCooldown(60 * 1000);
        }
      }
      throw err;
    }
  })();

  promise.catch(() => {
    if (clipCache.get(key) === promise) {
      clipCache.delete(key);
    }
  });

  clipCache.set(key, promise);
  return promise;
}

/**
 * Preload upcoming dialogue lines into memory and IndexedDB so advancing
 * scenes feels instantaneous with no loading pause.
 */
export function preloadVoiceLines(
  lines: ReadonlyArray<Pick<DialogueLine, 'speaker' | 'sprite' | 'text'>>
): void {
  for (const line of lines) {
    const key = makeKey(line);
    const staticUrl = VOICE_MANIFEST[key];
    if (!staticUrl || clipCache.has(key)) continue;
    void resolveClip(line, staticUrl).catch(() => {});
  }
}

/**
 * Gently save all pre-recorded story and boss MP3 clips into IndexedDB in the
 * background (zero API quota used) so future lines play instantaneously offline.
 */
export function warmVoiceCache(): void {
  if (typeof window === 'undefined' || warmupStarted) return;
  warmupStarted = true;

  const entries = Object.entries(VOICE_MANIFEST);
  let cursor = 0;

  const runWorker = async () => {
    while (cursor < entries.length) {
      const [key, staticUrl] = entries[cursor++];
      try {
        const alreadySaved = await getCachedVoice(key);
        if (alreadySaved) continue;
        const line = parseManifestKey(key);
        const res = await fetch(staticUrl, { cache: 'force-cache' });
        if (!res.ok) continue;
        const blob = await res.blob();
        await saveCachedVoice(key, {
          blob,
          speaker: line.speaker,
          sprite: line.sprite,
          source: 'static',
          fallbackMimeType: 'audio/mpeg',
        });
      } catch {
        // Ignore transient offline errors during background warmup.
      }
      // Small breather so background caching never competes with gameplay or animations.
      await new Promise((r) => setTimeout(r, 120));
    }
  };

  const start = () => {
    void Promise.all([runWorker(), runWorker()]);
  };

  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(start, { timeout: 3000 });
  } else {
    window.setTimeout(start, 1800);
  }
}

export function stopVoice(): void {
  activeRequestId++;
  ambient.setDucked(false);
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio = null;
  }
  activeUrl = null;
}

export async function playVoice(
  line: DialogueLine,
  callbacks: VoiceCallbacks
): Promise<void> {
  stopVoice();
  const reqId = activeRequestId;
  const key = makeKey(line);
  const staticUrl = VOICE_MANIFEST[key];

  callbacks.onStatus('loading', undefined, {
    source: staticUrl ? 'static' : 'gemini',
    notice: null,
  });

  let clip: ResolvedClip;
  try {
    clip = await resolveClip(line, staticUrl);
  } catch (err) {
    if (reqId !== activeRequestId) return;
    const message = err instanceof Error ? err.message : 'Could not load character voice.';
    callbacks.onStatus('error', message, {
      source: staticUrl ? 'static' : 'gemini',
      notice: null,
    });
    return;
  }

  if (reqId !== activeRequestId) return;

  const audio = new Audio(clip.url);
  audio.preload = 'auto';
  activeAudio = audio;
  activeUrl = clip.url;

  audio.onended = () => {
    if (reqId !== activeRequestId) return;
    activeAudio = null;
    activeUrl = null;
    ambient.setDucked(false);
    callbacks.onStatus('idle', undefined, { source: clip.source, notice: null });
    callbacks.onEnded?.();
  };

  audio.onerror = () => {
    if (reqId !== activeRequestId) return;
    activeAudio = null;
    activeUrl = null;
    ambient.setDucked(false);
    callbacks.onStatus('error', 'Audio playback failed.', { source: clip.source, notice: null });
  };

  try {
    ambient.setDucked(true);
    await audio.play();
    if (reqId !== activeRequestId) {
      audio.pause();
      ambient.setDucked(false);
      return;
    }
    callbacks.onStatus('playing', undefined, { source: clip.source, notice: null });
  } catch {
    if (reqId !== activeRequestId) return;
    activeAudio = null;
    activeUrl = null;
    ambient.setDucked(false);
    callbacks.onStatus('blocked', undefined, { source: clip.source, notice: null });
  }
}
