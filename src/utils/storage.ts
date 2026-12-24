import type { AssetDatabase, InspectionHeader, InspectionPoint, LineKey, SavedReport } from '../types';

const DB_NAME = 'aden_railinspect_db';
const DB_VERSION = 1;
const STORE_KV = 'kv_store';
const STORE_REPORTS = 'reports';

const LS_PREFIX = 'aden_ri_';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
      if (!db.objectStoreNames.contains(STORE_REPORTS)) {
        db.createObjectStore(STORE_REPORTS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function kvSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
    } catch {
      // Storage full fallback ignored safely
    }
  }
}

async function kvGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDb();
    const val = await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (val !== null) return val;
  } catch {
    // Fallback below
  }
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function saveAssetDb(dbData: AssetDatabase): Promise<void> {
  await kvSet('asset_db', dbData);
}

export async function loadAssetDb(): Promise<AssetDatabase | null> {
  return kvGet<AssetDatabase>('asset_db');
}

export interface WorkspaceDraft {
  header: InspectionHeader;
  lines: Record<LineKey, InspectionPoint[]>;
  activeLine: LineKey;
  updatedAt: string;
}

export async function saveWorkspaceDraft(draft: WorkspaceDraft): Promise<void> {
  await kvSet('workspace_draft', draft);
}

export async function loadWorkspaceDraft(): Promise<WorkspaceDraft | null> {
  return kvGet<WorkspaceDraft>('workspace_draft');
}

export async function saveReportToHistory(report: SavedReport): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_REPORTS, 'readwrite');
      tx.objectStore(STORE_REPORTS).put(report);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const all = await loadReportsHistory();
    const filtered = all.filter((r) => r.id !== report.id);
    filtered.unshift(report);
    try {
      localStorage.setItem(LS_PREFIX + 'reports', JSON.stringify(filtered.slice(0, 50)));
    } catch {
      // ignore quota error
    }
  }
}

export async function loadReportsHistory(): Promise<SavedReport[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<SavedReport[]>((resolve, reject) => {
      const tx = db.transaction(STORE_REPORTS, 'readonly');
      const req = tx.objectStore(STORE_REPORTS).getAll();
      req.onsuccess = () => resolve((req.result as SavedReport[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows.sort((a, b) => (b.updatedAt || b.savedAt).localeCompare(a.updatedAt || a.savedAt));
  } catch {
    try {
      const raw = localStorage.getItem(LS_PREFIX + 'reports');
      return raw ? (JSON.parse(raw) as SavedReport[]) : [];
    } catch {
      return [];
    }
  }
}

export async function deleteReportFromHistory(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_REPORTS, 'readwrite');
      tx.objectStore(STORE_REPORTS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const all = await loadReportsHistory();
    try {
      localStorage.setItem(LS_PREFIX + 'reports', JSON.stringify(all.filter((r) => r.id !== id)));
    } catch {
      // ignore
    }
  }
}

export function loadPref<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(LS_PREFIX + 'pref_' + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function savePref<T>(key: string, val: T): void {
  try {
    localStorage.setItem(LS_PREFIX + 'pref_' + key, JSON.stringify(val));
  } catch {
    // ignore
  }
}
