export type LocalEvidenceKind = 'video' | 'photo' | 'gps' | 'transcript' | 'summary' | 'note';
export type LocalEvidenceStatus = 'pending' | 'confirmed' | 'deleted';

export interface LocalEvidenceRecord {
  id: string;
  incidentId: string;
  kind: LocalEvidenceKind;
  status: LocalEvidenceStatus;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
  metadata?: Record<string, string | number | boolean | null>;
  blob?: Blob;
  text?: string;
}

const DATABASE_NAME = 'safespace-device-evidence';
const DATABASE_VERSION = 1;
const STORE_NAME = 'evidence';

const canUseIndexedDb = () => typeof window !== 'undefined' && 'indexedDB' in window;

const openDatabase = (): Promise<IDBDatabase> => {
  if (!canUseIndexedDb()) return Promise.reject(new Error('Device storage is unavailable in this browser.'));

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('incidentId', 'incidentId', { unique: false });
        store.createIndex('status', 'status', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to open device evidence storage.'));
  });
};

const requestTransaction = async <T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore, resolve: (value: T) => void, reject: (reason?: unknown) => void) => void
): Promise<T> => {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    operation(transaction.objectStore(STORE_NAME), resolve, reject);
    transaction.oncomplete = () => db.close();
    transaction.onerror = () => reject(transaction.error || new Error('Device storage operation failed.'));
    transaction.onabort = () => reject(transaction.error || new Error('Device storage operation was interrupted.'));
  });
};

export const saveLocalEvidence = async (record: LocalEvidenceRecord): Promise<void> => {
  await requestTransaction<void>('readwrite', (store, resolve, reject) => {
    const request = store.put(record);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export const listLocalEvidence = async (incidentId?: string): Promise<LocalEvidenceRecord[]> => {
  return requestTransaction<LocalEvidenceRecord[]>('readonly', (store, resolve, reject) => {
    const request = incidentId ? store.index('incidentId').getAll(incidentId) : store.getAll();
    request.onsuccess = () => resolve((request.result as LocalEvidenceRecord[]).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    request.onerror = () => reject(request.error);
  });
};

export const updateLocalEvidenceStatus = async (id: string, status: LocalEvidenceStatus): Promise<void> => {
  await requestTransaction<void>('readwrite', (store, resolve, reject) => {
    const getRequest = store.get(id);
    getRequest.onsuccess = () => {
      const existing = getRequest.result as LocalEvidenceRecord | undefined;
      if (!existing) {
        reject(new Error('Evidence item was not found on this device.'));
        return;
      }
      const putRequest = store.put({ ...existing, status });
      putRequest.onsuccess = () => resolve();
      putRequest.onerror = () => reject(putRequest.error);
    };
    getRequest.onerror = () => reject(getRequest.error);
  });
};

export const deleteLocalEvidence = async (id: string): Promise<void> => {
  await updateLocalEvidenceStatus(id, 'deleted');
};

export const estimateDeviceStorage = async (): Promise<StorageEstimate | null> => {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return null;
  return navigator.storage.estimate();
};

export const makeEvidenceId = () => `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
