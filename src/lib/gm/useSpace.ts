"use client";

import { useCallback, useEffect, useState } from "react";
import { idb, notifySpaceChange, onSpaceChange, type Folder, type SavedExam, type SavedPdf, type SpaceFile, type StoreName } from "./idb";

/** Live view of the personal workspace (folders, files) and saved exams in IndexedDB */
export function useSpace() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [files, setFiles] = useState<SpaceFile[]>([]);
  const [exams, setExams] = useState<SavedExam[]>([]);
  const [pdfs, setPdfs] = useState<SavedPdf[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [f, fi, ex, pd] = await Promise.all([
        idb.all<Folder>("folders"),
        idb.all<SpaceFile>("files"),
        idb.all<SavedExam>("exams"),
        idb.all<SavedPdf>("pdfs"),
      ]);
      setFolders(f.sort((a, b) => a.createdAt - b.createdAt));
      setFiles(fi.sort((a, b) => b.updatedAt - a.updatedAt));
      setExams(ex.sort((a, b) => b.savedAt - a.savedAt));
      setPdfs(pd.sort((a, b) => b.savedAt - a.savedAt));
      setReady(true);
    } catch {
      setError("הדפדפן חוסם אחסון מקומי (IndexedDB). נסו לצאת ממצב גלישה בסתר.");
      setReady(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial read from IndexedDB
    reload();
    return onSpaceChange(reload);
  }, [reload]);

  return { folders, files, exams, pdfs, ready, error, reload };
}

export async function saveAndNotify<T>(store: StoreName, value: T) {
  await idb.put(store, value);
  notifySpaceChange();
}

export async function deleteAndNotify(store: StoreName, id: string) {
  await idb.del(store, id);
  notifySpaceChange();
}
