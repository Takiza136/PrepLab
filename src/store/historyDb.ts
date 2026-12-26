import type { PipelineStep } from '../../lib/preprocessor.d.mts';
import type { DatasetFileFormat, DatasetSourceKind } from '../utils/fileLoader.ts';

export interface StoredSessionRecord {
  id: string;
  fileName: string;
  fileSize: number;
  source: DatasetSourceKind;
  sampleId?: string;
  format: DatasetFileFormat;
  delimiter: string;
  sheetNames: string[];
  activeSheet: string | null;
  columns: string[];
  rows: string[][];
  steps: PipelineStep[];
  rowCount: number;
  colCount: number;
  beforeScore: number;
  afterScore: number;
  updatedAt: number;
}

const DB_NAME = 'preplab_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'sessions';
const MAX_STORED_SESSIONS = 8;

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openHistoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function listStoredSessions(): Promise<StoredSessionRecord[]> {
  if (!isIndexedDbAvailable()) return [];
  let db: IDBDatabase | null = null;
  try {
    db = await openHistoryDb();
    return await new Promise<StoredSessionRecord[]>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredSessionRecord[]) || [];
        items.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  } finally {
    db?.close();
  }
}

export async function saveStoredSession(record: StoredSessionRecord): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  let db: IDBDatabase | null = null;
  try {
    db = await openHistoryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    // Prune oldest sessions past MAX_STORED_SESSIONS to keep local storage tidy
    const all = await listStoredSessions();
    if (all.length > MAX_STORED_SESSIONS) {
      const toDelete = all.slice(MAX_STORED_SESSIONS);
      const pruneDb = await openHistoryDb();
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = pruneDb.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          for (const item of toDelete) {
            store.delete(item.id);
          }
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } finally {
        pruneDb.close();
      }
    }
  } catch {
    // Fail quietly if quota exceeded or private browsing disables IndexedDB
  } finally {
    db?.close();
  }
}

export async function deleteStoredSession(id: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  let db: IDBDatabase | null = null;
  try {
    db = await openHistoryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  } finally {
    db?.close();
  }
}

export async function clearStoredSessions(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  let db: IDBDatabase | null = null;
  try {
    db = await openHistoryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  } finally {
    db?.close();
  }
}
