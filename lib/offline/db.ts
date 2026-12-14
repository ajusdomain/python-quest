// D4 — IndexedDB persistence for offline attempts and progress cache.

const DB_NAME = 'python-quest';
const DB_VERSION = 1;

export interface QueuedAttempt {
  /** client-generated UUID; also used as idempotency key */
  key: string;
  userId: string;
  missionId: string;
  challengeId: string;
  challengeType: string;
  startedAt: string;
  completedAt: string;
  success: boolean;
  hintsUsed: number;
  timeTakenSeconds: number;
  errorType: string;
  xpAwarded: number;
  /** 'pending' | 'failed' | 'synced' */
  status: 'pending' | 'failed' | 'synced';
  attempts: number;
  lastError?: string;
  createdAt: string;
}

export interface CachedProgress {
  userId: string;
  totalXp: number;
  missionsCompleted: number;
  challengesCompleted: number;
  cachedAt: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('attempts')) {
        const store = db.createObjectStore('attempts', { keyPath: 'key' });
        store.createIndex('byUser', 'userId', { unique: false });
        store.createIndex('byStatus', 'status', { unique: false });
      }
      if (!db.objectStoreNames.contains('progress')) {
        db.createObjectStore('progress', { keyPath: 'userId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        t.oncomplete = () => db.close();
      })
  );
}

export async function enqueueAttempt(a: Omit<QueuedAttempt, 'status' | 'attempts' | 'createdAt'>): Promise<void> {
  const record: QueuedAttempt = {
    ...a,
    status: 'pending',
    attempts: 0,
    createdAt: new Date().toISOString(),
  };
  await tx('attempts', 'readwrite', (s) => s.put(record));
}

export async function listAttempts(userId: string): Promise<QueuedAttempt[]> {
  const all = await tx<QueuedAttempt[]>('attempts', 'readonly', (s) => s.getAll() as IDBRequest<QueuedAttempt[]>);
  return all.filter((a) => a.userId === userId);
}

export async function listPendingAttempts(userId: string): Promise<QueuedAttempt[]> {
  const all = await listAttempts(userId);
  return all.filter((a) => a.status === 'pending' || a.status === 'failed');
}

export async function updateAttempt(key: string, patch: Partial<QueuedAttempt>): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction('attempts', 'readwrite');
    const store = t.objectStore('attempts');
    const getReq = store.get(key);
    getReq.onsuccess = () => {
      const existing = getReq.result as QueuedAttempt | undefined;
      if (existing) store.put({ ...existing, ...patch });
    };
    t.oncomplete = () => { db.close(); resolve(); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
}

export async function cacheProgress(p: CachedProgress): Promise<void> {
  await tx('progress', 'readwrite', (s) => s.put(p));
}

export async function getCachedProgress(userId: string): Promise<CachedProgress | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction('progress', 'readonly');
    const req = t.objectStore('progress').get(userId);
    req.onsuccess = () => resolve((req.result as CachedProgress) ?? null);
    req.onerror = () => reject(req.error);
  });
}
