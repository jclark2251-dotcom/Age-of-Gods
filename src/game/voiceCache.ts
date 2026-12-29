const DB_NAME = 'age-of-gods-voice-cache';
const STORE_NAME = 'clips';
const DB_VERSION = 2;

export type CachedVoiceSource = 'static' | 'gemini';

export interface CachedVoiceRecord {
  key: string;
  speaker: string;
  sprite?: string;
  source: CachedVoiceSource;
  mimeType: string;
  size: number;
  savedAt: number;
  blob: Blob;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openVoiceDb(): Promise<IDBDatabase | null> {
  if (!isIndexedDbAvailable()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (db.objectStoreNames.contains(STORE_NAME)) {
          db.deleteObjectStore(STORE_NAME);
        }
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

export async function getCachedVoice(
  key: string
): Promise<{ blob: Blob; source: CachedVoiceSource } | null> {
  const db = await openVoiceDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);

      req.onsuccess = () => {
        const record = req.result as CachedVoiceRecord | undefined;
        if (!record?.blob || record.blob.size === 0) {
          resolve(null);
          return;
        }
        const blob =
          record.blob.type || !record.mimeType
            ? record.blob
            : new Blob([record.blob], { type: record.mimeType });
        resolve({ blob, source: record.source });
      };

      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedVoice(
  key: string,
  entry: {
    blob: Blob;
    speaker: string;
    sprite?: string;
    source: CachedVoiceSource;
    fallbackMimeType?: string;
  }
): Promise<void> {
  if (!entry.blob || entry.blob.size === 0) return;
  const db = await openVoiceDb();
  if (!db) return;

  const mimeType = entry.blob.type || entry.fallbackMimeType || 'audio/wav';
  const normalizedBlob = entry.blob.type
    ? entry.blob
    : new Blob([entry.blob], { type: mimeType });

  const record: CachedVoiceRecord = {
    key,
    speaker: entry.speaker,
    sprite: entry.sprite,
    source: entry.source,
    mimeType,
    size: normalizedBlob.size,
    savedAt: Date.now(),
    blob: normalizedBlob,
  };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);

      req.onsuccess = () => resolve();
      req.onerror = () => {
        if (req.error?.name === 'QuotaExceededError') {
          console.warn('[voiceCache] IndexedDB storage quota reached; clip kept in memory only.');
        }
        resolve();
      };
      tx.onabort = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getVoiceCacheCount(): Promise<number> {
  const db = await openVoiceDb();
  if (!db) return 0;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.count();

      req.onsuccess = () => resolve(typeof req.result === 'number' ? req.result : 0);
      req.onerror = () => resolve(0);
    } catch {
      resolve(0);
    }
  });
}

export async function clearVoiceCache(): Promise<void> {
  const db = await openVoiceDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();

      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
