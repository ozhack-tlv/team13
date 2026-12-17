"use client";

import { Download, KeyRound, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { DEFAULT_MODELS, type AiProvider } from "@/lib/gm/grader";
import { useStore } from "@/lib/gm/store";
import { idb, notifySpaceChange, type Folder, type SavedExam, type SpaceFile } from "@/lib/gm/idb";
import { btn, input, Modal } from "./ui";

export function AiModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="חיבור AI אמיתי (אופציונלי)">
      <AiForm onClose={onClose} />
    </Modal>
  );
}

// Mounted only while the modal is open, so it always starts from the saved config
function AiForm({ onClose }: { onClose: () => void }) {
  const { ai, setAi, toast } = useStore();
  const [provider, setProvider] = useState<AiProvider>(ai?.provider ?? "openai");
  const [key, setKey] = useState(ai?.key ?? "");
  const [model, setModel] = useState(ai?.model ?? DEFAULT_MODELS[ai?.provider ?? "openai"]);

  const save = () => {
    if (key.trim().length < 10) {
      toast("המפתח קצר מדי – בדקו שהעתקתם אותו במלואו", "error");
      return;
    }
    setAi({ provider, key: key.trim(), model: model.trim() || DEFAULT_MODELS[provider] });
    toast("ה-AI חובר! מעכשיו הבדיקה תתבצע מול מודל שפה אמיתי");
    onClose();
  };

  return (
    <>
      <p className="mb-4 text-sm text-muted">
        gmaster עובד מצוין גם בלי AI – הבודק המובנה מנתח את התשובה לפי המחוון. אם תרצו משוב עשיר יותר, הדביקו מפתח
        API של OpenAI או Gemini, והתשובה תיבדק מול מודל שפה לפי המחוון המדויק של השאלה.
      </p>
      <div className="mb-4 grid grid-cols-2 gap-2">
        {(["openai", "gemini"] as AiProvider[]).map((p) => (
          <button
            key={p}
            onClick={() => {
              setProvider(p);
              setModel(DEFAULT_MODELS[p]);
            }}
            className={`rounded-xl border-2 px-3 py-3 font-semibold transition ${
              provider === p ? "border-brand bg-brand-soft text-brand" : "border-line hover:border-brand/40"
            }`}
          >
            {p === "openai" ? "OpenAI" : "Google Gemini"}
          </button>
        ))}
      </div>
      <label className="mb-1 block text-sm font-semibold">מפתח API</label>
      <div className="relative mb-3">
        <KeyRound className="absolute start-3 top-3 size-4 text-muted" />
        <input
          type="password"
          dir="ltr"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={provider === "openai" ? "sk-..." : "AIza..."}
          className={`${input} ps-9 text-left`}
          autoComplete="off"
        />
      </div>
      <label className="mb-1 block text-sm font-semibold">מודל</label>
      <input dir="ltr" value={model} onChange={(e) => setModel(e.target.value)} className={`${input} mb-4 text-left`} />
      <p className="mb-5 flex gap-2 rounded-xl bg-paper p-3 text-xs text-muted">
        <ShieldCheck className="size-4 shrink-0 text-ok" />
        המפתח נשמר רק בדפדפן הזה ונשלח ישירות לספק שבחרתם. הוא אינו נכלל בקובץ הגיבוי. אל תשתמשו במפתח במחשב משותף.
      </p>
      <div className="flex flex-wrap gap-2">
        <button onClick={save} className={btn.primary}>
          שמירה וחיבור
        </button>
        {ai && (
          <button
            onClick={() => {
              setAi(null);
              setKey("");
              toast("ה-AI נותק – חוזרים לבודק המובנה", "info");
              onClose();
            }}
            className={btn.secondary}
          >
            ניתוק
          </button>
        )}
        <button onClick={onClose} className={btn.ghost}>
          ביטול
        </button>
      </div>
    </>
  );
}

export function DataModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, importData, resetAll, toast } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const exportJson = async () => {
    let space: { folders: Folder[]; files: SpaceFile[]; exams: SavedExam[] } | undefined;
    try {
      space = { folders: await idb.all<Folder>("folders"), files: await idb.all<SpaceFile>("files"), exams: await idb.all<SavedExam>("exams") };
    } catch {
      space = undefined;
    }
    const blob = new Blob([JSON.stringify({ ...data, space }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gmaster-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("קובץ הגיבוי ירד למחשב");
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      const ok = importData(parsed);
      if (ok && parsed.space) {
        const sp = parsed.space as { folders?: Folder[]; files?: SpaceFile[]; exams?: SavedExam[] };
        if (Array.isArray(sp.folders)) await idb.putMany("folders", sp.folders);
        if (Array.isArray(sp.files)) await idb.putMany("files", sp.files);
        if (Array.isArray(sp.exams)) await idb.putMany("exams", sp.exams);
        notifySpaceChange();
      }
      if (ok) {
        toast("הנתונים שוחזרו בהצלחה");
        onClose();
      } else toast("הקובץ אינו גיבוי תקין של gmaster", "error");
    } catch {
      toast("לא הצלחנו לקרוא את הקובץ", "error");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const solved = Object.values(data.attempts).filter((a) => a.result).length;

  return (
    <Modal open={open} onClose={() => { setConfirmReset(false); onClose(); }} title="ייצוא / ייבוא נתונים">
      <p className="mb-4 text-sm text-muted">
        כל ההתקדמות נשמרת בדפדפן הזה. כדי לעבור למכשיר אחר – ייצאו קובץ גיבוי וייבאו אותו שם.
      </p>
      <div className="mb-5 grid grid-cols-3 gap-2 text-center">
        <Stat n={solved} label="שאלות שנבדקו" />
        <Stat n={data.customQuestions.length} label="שאלות שהוספתם" />
        <Stat n={Object.values(data.flashcards).filter((v) => v === "known").length} label="מושגים בשליטה" />
      </div>
      <div className="flex flex-col gap-2">
        <button onClick={exportJson} className={btn.primary}>
          <Download className="size-4" /> ייצוא גיבוי (JSON)
        </button>
        <button onClick={() => fileRef.current?.click()} className={btn.secondary}>
          <Upload className="size-4" /> ייבוא מקובץ גיבוי
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        {!confirmReset ? (
          <button onClick={() => setConfirmReset(true)} className={`${btn.ghost} mt-2 text-bad hover:bg-red-50 hover:text-bad`}>
            <Trash2 className="size-4" /> איפוס כל הנתונים
          </button>
        ) : (
          <div className="mt-2 rounded-xl border border-bad/30 bg-red-50 p-3 text-sm">
            <p className="mb-2 font-semibold text-bad">בטוחים? כל ההתקדמות והשאלות שהוספתם יימחקו.</p>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  resetAll();
                  try {
                    await Promise.all([idb.clear("folders"), idb.clear("files"), idb.clear("exams"), idb.clear("pdfs")]);
                    notifySpaceChange();
                  } catch {
                    /* ignore */
                  }
                  setConfirmReset(false);
                  toast("כל הנתונים אופסו", "info");
                  onClose();
                }}
                className="rounded-lg bg-bad px-3 py-1.5 font-semibold text-white"
              >
                כן, למחוק
              </button>
              <button onClick={() => setConfirmReset(false)} className={btn.ghost}>
                ביטול
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-xl bg-paper p-3">
      <div className="font-display text-2xl font-bold text-brand">{n}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
