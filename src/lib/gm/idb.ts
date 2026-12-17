"use client";

// Tiny IndexedDB wrapper for the personal workspace and saved exams.

export interface Folder {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export interface SpaceFile {
  id: string;
  folderId: string;
  name: string;
  kind: "pdf" | "txt" | "md" | "docx" | "note";
  text: string;
  size: number;
  createdAt: number;
  updatedAt: number;
}

export interface SavedExam {
  id: string;
  subject: string;
  title: string;
  year: string;
  season: string;
  questionnaire?: string;
  examText: string;
  solutionText: string;
  origin: "catalog" | "upload";
  savedAt: number;
}

/** A PDF file the student keeps on this device (the original file, viewable offline) */
export interface SavedPdf {
  id: string;
  subject: string;
  title: string;
  /** e.g. "קיץ 2026 · שאלון 22261" */
  meta: string;
  /** what the file is: "צפייה בשאלון" / "צפייה בפתרונות" / … */
  label: string;
  /** link of the matching file on Yoel Geva's site, when it was added from there */
  sourceUrl?: string;
  fileName: string;
  size: number;
  blob: Blob;
  savedAt: number;
}

export type StoreName = "folders" | "files" | "exams" | "pdfs";
const DB_NAME = "gmaster";
const DB_VERSION = 2;

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of ["folders", "files", "exams", "pdfs"] as StoreName[]) {
        if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function tx<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        t.oncomplete = () => resolve((req ? req.result : undefined) as T);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      }),
  );
}

export const idb = {
  all: <T>(store: StoreName) => tx<T[]>(store, "readonly", (s) => s.getAll()),
  put: <T>(store: StoreName, value: T) => tx<void>(store, "readwrite", (s) => s.put(value)),
  del: (store: StoreName, id: string) => tx<void>(store, "readwrite", (s) => s.delete(id)),
  clear: (store: StoreName) => tx<void>(store, "readwrite", (s) => s.clear()),
  putMany: async <T>(store: StoreName, values: T[]) => {
    const db = await open();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction(store, "readwrite");
      const s = t.objectStore(store);
      values.forEach((v) => s.put(v));
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  },
};

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const wordCount = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

// --- change notifications so different screens stay in sync ---
const listeners = new Set<() => void>();
export function onSpaceChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function notifySpaceChange() {
  listeners.forEach((fn) => fn());
}
