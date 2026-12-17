"use client";

import {
  ClipboardPaste,
  FileText,
  FileType2,
  FolderOpen,
  FolderPlus,
  Folders,
  Loader2,
  MoreVertical,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { ACCEPT, extractText } from "@/lib/gm/extract";
import { idb, notifySpaceChange, uid, wordCount, type Folder, type SpaceFile } from "@/lib/gm/idb";
import { useStore } from "@/lib/gm/store";
import { deleteAndNotify, saveAndNotify, useSpace } from "@/lib/gm/useSpace";
import { StudioBar } from "./StudioBar";
import { btn, Card, input, Modal, SectionTitle } from "./ui";

export const FOLDER_COLORS: Record<string, { dot: string; soft: string; label: string }> = {
  blue: { dot: "bg-blue-500", soft: "bg-blue-50", label: "כחול" },
  amber: { dot: "bg-amber-500", soft: "bg-amber-50", label: "כתום" },
  rose: { dot: "bg-rose-500", soft: "bg-rose-50", label: "ורוד" },
  violet: { dot: "bg-violet-500", soft: "bg-violet-50", label: "סגול" },
  teal: { dot: "bg-teal-500", soft: "bg-teal-50", label: "טורקיז" },
  green: { dot: "bg-green-600", soft: "bg-green-50", label: "ירוק" },
  slate: { dot: "bg-slate-500", soft: "bg-slate-100", label: "אפור" },
};

const KIND_LABEL: Record<SpaceFile["kind"], string> = { pdf: "PDF", docx: "Word", txt: "TXT", md: "MD", note: "סיכום" };

export function MySpace() {
  const { toast } = useStore();
  const { folders, files, ready, error } = useSpace();
  const [active, setActive] = useState<string>("all"); // "all" | "none" | folderId
  const [query, setQuery] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [editing, setEditing] = useState<SpaceFile | null>(null);
  const [folderModal, setFolderModal] = useState<Folder | "new" | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const togglePick = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const folderOf = (id: string) => folders.find((f) => f.id === id);
  const targetFolder = active !== "all" && active !== "none" ? active : "";

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return files.filter((f) => {
      if (!q) return active === "all" || (active === "none" ? !folderOf(f.folderId) : f.folderId === active);
      return f.name.toLowerCase().includes(q) || f.text.toLowerCase().includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, active, query, folders]);

  const upload = async (list: FileList | File[]) => {
    const arr = Array.from(list);
    if (!arr.length) return;
    let ok = 0;
    for (const file of arr) {
      setUploading(file.name);
      try {
        const { kind, text } = await extractText(file);
        const now = Date.now();
        await idb.put<SpaceFile>("files", { id: uid("file"), folderId: targetFolder, name: file.name, kind, text, size: file.size, createdAt: now, updatedAt: now });
        ok++;
      } catch (e) {
        toast(`${file.name}: ${e instanceof Error ? e.message : "שגיאה"}`, "error");
      }
    }
    setUploading(null);
    notifySpaceChange();
    if (ok) toast(ok === 1 ? "הקובץ הועלה והטקסט חולץ" : `${ok} קבצים הועלו והטקסט חולץ`);
  };

  const deleteFolder = async (f: Folder) => {
    const inside = files.filter((x) => x.folderId === f.id);
    for (const x of inside) await idb.del("files", x.id);
    await deleteAndNotify("folders", f.id);
    if (active === f.id) setActive("all");
    setConfirmDel(null);
    setMenu(null);
    toast(`התיקייה "${f.name}" נמחקה${inside.length ? ` עם ${inside.length} קבצים` : ""}`, "info");
  };

  const highlight = (text: string) => {
    const q = query.trim();
    if (!q) return text.slice(0, 160);
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return text.slice(0, 160);
    const s = Math.max(0, i - 60);
    return (
      <>
        {s > 0 && "…"}
        {text.slice(s, i)}
        <mark className="gm-mark">{text.slice(i, i + q.length)}</mark>
        {text.slice(i + q.length, i + q.length + 100)}…
      </>
    );
  };

  const title = active === "all" ? "כל הקבצים" : active === "none" ? "ללא תיקייה" : folderOf(active)?.name ?? "";

  return (
    <div>
      <SectionTitle kicker="המרחב האישי שלי" title="כל חומרי הלימוד שלכם במקום אחד" sub="קבצים וסיכומים נשמרים רק במכשיר הזה. אפשר לחפש בטקסט שלהם, לערוך אותו, ולסמן קבצים כדי ליצור מהם כרטיסיות, בוחן או מצגת." />
      {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-bad">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        {/* folders */}
        <Card className="h-fit p-3 lg:sticky lg:top-24">
          <div className="mb-2 flex items-center justify-between px-2">
            <h2 className="font-bold">תיקיות</h2>
            <button onClick={() => setFolderModal("new")} className="rounded-lg p-1.5 text-brand hover:bg-brand-soft" aria-label="תיקייה חדשה" title="תיקייה חדשה">
              <FolderPlus className="size-5" />
            </button>
          </div>
          <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
            <FolderBtn active={active === "all"} onClick={() => setActive("all")} icon={<Folders className="size-4" />} label="כל הקבצים" count={files.length} />
            {folders.map((f) => (
              <div key={f.id} className="relative flex shrink-0 items-center">
                <FolderBtn
                  active={active === f.id}
                  onClick={() => setActive(f.id)}
                  icon={<span className={`size-3 rounded-full ${FOLDER_COLORS[f.color]?.dot ?? "bg-slate-500"}`} />}
                  label={f.name}
                  count={files.filter((x) => x.folderId === f.id).length}
                />
                <button onClick={() => setMenu(menu === f.id ? null : f.id)} className="absolute end-1 rounded p-1 text-muted hover:bg-paper" aria-label={`פעולות לתיקייה ${f.name}`}>
                  <MoreVertical className="size-4" />
                </button>
                {menu === f.id && (
                  <div className="gm-pop absolute end-0 top-9 z-20 w-44 rounded-lg border border-line bg-white p-1 shadow-md">
                    <button onClick={() => { setFolderModal(f); setMenu(null); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-paper">
                      <Pencil className="size-4" /> שינוי שם וצבע
                    </button>
                    {confirmDel === f.id ? (
                      <button onClick={() => deleteFolder(f)} className="flex w-full items-center gap-2 rounded-lg bg-bad px-3 py-2 text-sm font-semibold text-white">
                        <Trash2 className="size-4" /> בטוח? למחוק
                      </button>
                    ) : (
                      <button onClick={() => setConfirmDel(f.id)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-bad hover:bg-red-50">
                        <Trash2 className="size-4" /> מחיקת תיקייה
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
            {files.some((f) => !folderOf(f.folderId)) && (
              <FolderBtn active={active === "none"} onClick={() => setActive("none")} icon={<FolderOpen className="size-4" />} label="ללא תיקייה" count={files.filter((f) => !folderOf(f.folderId)).length} />
            )}
          </nav>
          {folders.length === 0 && ready && (
            <button onClick={() => setFolderModal("new")} className="mt-2 w-full rounded-xl border border-dashed border-line p-3 text-sm text-muted hover:border-brand/40">
              צרו תיקייה ראשונה, למשל &quot;סיכומים באזרחות&quot;
            </button>
          )}
        </Card>

        {/* files */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            upload(e.dataTransfer.files);
          }}
          className="relative min-h-[400px]"
        >
          {dragging && (
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-2xl border-4 border-dashed border-brand bg-brand-soft/80">
              <p className="flex items-center gap-2 text-lg font-bold text-brand">
                <UploadCloud className="size-7" /> שחררו כאן להעלאה ל{title}
              </p>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute start-3 top-3 size-5 text-muted" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חיפוש בכל הסיכומים והקבצים…" className={`${input} ps-10`} aria-label="חיפוש במרחב" />
            </div>
            <button onClick={() => fileRef.current?.click()} className={btn.primary} disabled={!!uploading}>
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />} העלאת קבצים
            </button>
            <button onClick={() => setNoteOpen(true)} className={btn.secondary}>
              <ClipboardPaste className="size-4" /> צור סיכום / הדבק טקסט חדש
            </button>
            <input ref={fileRef} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { if (e.target.files) upload(e.target.files); e.target.value = ""; }} />
          </div>

          {uploading && (
            <p className="mb-3 flex items-center gap-2 rounded-xl bg-brand-soft p-3 text-sm font-semibold text-brand">
              <Loader2 className="size-4 animate-spin" /> מחלץ טקסט מ-{uploading}…
            </p>
          )}

          <h2 className="mb-3 font-bold">
            {query ? `תוצאות חיפוש (${shown.length})` : title}
          </h2>

          {!ready ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-line/50" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <Card className="grid place-items-center gap-3 border-dashed p-10 text-center">
              <UploadCloud className="size-12 text-brand/60" />
              <p className="font-semibold">{query ? "לא נמצאו קבצים שמכילים את החיפוש" : "התיקייה ריקה"}</p>
              {!query && <p className="max-w-sm text-sm text-muted">גררו לכאן קבצי PDF, Word, TXT או MD – או הדביקו סיכום מהשיעור. הטקסט יחולץ ויישמר אצלכם במכשיר.</p>}
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {shown.map((f) => {
                const folder = folderOf(f.folderId);
                return (
                  <div key={f.id} className="relative">
                    <input
                      type="checkbox"
                      checked={picked.includes(`file:${f.id}`)}
                      onChange={() => togglePick(`file:${f.id}`)}
                      aria-label={`בחירת ${f.name} ליצירת חומרי למידה`}
                      className="absolute start-4 top-[18px] z-10 size-4 accent-[var(--color-brand)]"
                    />
                  <button onClick={() => setEditing(f)} className="h-full w-full text-start">
                    <Card className={`flex h-full flex-col gap-2 p-4 transition hover:border-brand ${picked.includes(`file:${f.id}`) ? "border-brand" : ""}`}>
                      <div className="flex items-center gap-2 ps-7">
                        {f.kind === "note" ? <FileText className="size-5 text-brand" /> : <FileType2 className="size-5 text-brand" />}
                        <span className="flex-1 truncate font-semibold">{f.name}</span>
                        <span className="rounded bg-paper px-1.5 py-0.5 text-[11px] font-semibold text-muted">{KIND_LABEL[f.kind]}</span>
                      </div>
                      <p className="line-clamp-3 text-sm text-muted">{highlight(f.text)}</p>
                      <div className="mt-auto flex items-center gap-2 text-xs text-muted">
                        {folder && (
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${FOLDER_COLORS[folder.color]?.soft}`}>
                            <span className={`size-2 rounded-full ${FOLDER_COLORS[folder.color]?.dot}`} />
                            {folder.name}
                          </span>
                        )}
                        <span>{wordCount(f.text)} מילים</span>
                        <span className="ms-auto">{new Date(f.updatedAt).toLocaleDateString("he-IL")}</span>
                      </div>
                    </Card>
                  </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <StudioBar ids={picked.filter((id) => files.some((f) => `file:${f.id}` === id))} onClear={() => setPicked([])} />
      <FolderModal value={folderModal} onClose={() => setFolderModal(null)} onCreated={(id) => setActive(id)} />
      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title="צור סיכום / הדבק טקסט חדש" wide>
        <NoteForm folders={folders} defaultFolder={targetFolder} onClose={() => setNoteOpen(false)} />
      </Modal>
      <Modal open={!!editing} onClose={() => setEditing(null)} title="צפייה ועריכה" wide>
        {editing && <FileEditor file={editing} folders={folders} onClose={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function FolderBtn({ active, onClick, icon, label, count }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; count: number }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full shrink-0 items-center gap-2 rounded-lg py-2 ps-3 pe-8 text-start text-sm font-semibold transition ${active ? "bg-brand-soft text-brand" : "hover:bg-paper"}`}
    >
      {icon}
      <span className="flex-1 truncate">{label}</span>
      <span className="text-xs text-muted">{count}</span>
    </button>
  );
}

function FolderModal({ value, onClose, onCreated }: { value: Folder | "new" | null; onClose: () => void; onCreated: (id: string) => void }) {
  return (
    <Modal open={!!value} onClose={onClose} title={value === "new" ? "תיקייה חדשה" : "עריכת תיקייה"}>
      {value && <FolderForm value={value} onClose={onClose} onCreated={onCreated} />}
    </Modal>
  );
}

function FolderForm({ value, onClose, onCreated }: { value: Folder | "new"; onClose: () => void; onCreated: (id: string) => void }) {
  const { toast } = useStore();
  const [name, setName] = useState(value === "new" ? "" : value.name);
  const [color, setColor] = useState(value === "new" ? "blue" : value.color);
  const save = async () => {
    if (!name.trim()) {
      toast("תנו לתיקייה שם", "error");
      return;
    }
    if (value === "new") {
      const f: Folder = { id: uid("folder"), name: name.trim(), color, createdAt: Date.now() };
      await saveAndNotify("folders", f);
      onCreated(f.id);
      toast(`התיקייה "${f.name}" נוצרה`);
    } else {
      await saveAndNotify("folders", { ...value, name: name.trim(), color });
      toast("התיקייה עודכנה");
    }
    onClose();
  };
  return (
    <div className="flex flex-col gap-4">
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="למשל: היסטוריה – מלחמת העולם השנייה" className={input} autoFocus onKeyDown={(e) => e.key === "Enter" && save()} />
      <div className="flex flex-wrap gap-2">
        {Object.entries(FOLDER_COLORS).map(([id, c]) => (
          <button key={id} onClick={() => setColor(id)} aria-label={c.label} aria-pressed={color === id} className={`grid size-9 place-items-center rounded-full ${c.soft} ${color === id ? "ring-2 ring-brand ring-offset-2" : ""}`}>
            <span className={`size-4 rounded-full ${c.dot}`} />
          </button>
        ))}
      </div>
      <button onClick={save} className={btn.primary}>
        שמירה
      </button>
    </div>
  );
}

function NoteForm({ folders, defaultFolder, onClose }: { folders: Folder[]; defaultFolder: string; onClose: () => void }) {
  const { toast } = useStore();
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [folderId, setFolderId] = useState(defaultFolder);
  const save = async () => {
    if (text.trim().length < 10) {
      toast("הדביקו או כתבו לפחות כמה משפטים", "error");
      return;
    }
    const now = Date.now();
    await saveAndNotify<SpaceFile>("files", {
      id: uid("file"),
      folderId,
      name: name.trim() || `סיכום ${new Date().toLocaleDateString("he-IL")}`,
      kind: "note",
      text: text.trim(),
      size: text.length,
      createdAt: now,
      updatedAt: now,
    });
    toast("הסיכום נשמר במרחב");
    onClose();
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="שם הסיכום" className={input} />
        <select value={folderId} onChange={(e) => setFolderId(e.target.value)} className={input} aria-label="תיקייה">
          <option value="">ללא תיקייה</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={12} placeholder="הדביקו כאן סיכום מהשיעור, טקסט מ-Google Docs או כל חומר לימוד…" className={`${input} leading-relaxed`} />
      <p className="text-xs text-muted">{wordCount(text)} מילים</p>
      <button onClick={save} className={btn.primary}>
        שמירה במרחב
      </button>
    </div>
  );
}

function FileEditor({ file, folders, onClose }: { file: SpaceFile; folders: Folder[]; onClose: () => void }) {
  const { toast, go } = useStore();
  const [name, setName] = useState(file.name);
  const [text, setText] = useState(file.text);
  const [folderId, setFolderId] = useState(file.folderId);
  const [confirm, setConfirm] = useState(false);
  const dirty = name !== file.name || text !== file.text || folderId !== file.folderId;
  const save = async () => {
    await saveAndNotify<SpaceFile>("files", { ...file, name: name.trim() || file.name, text, folderId, updatedAt: Date.now() });
    toast(folderId !== file.folderId ? "הקובץ הועבר ונשמר" : "השינויים נשמרו");
    onClose();
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <input value={name} onChange={(e) => setName(e.target.value)} className={`${input} font-semibold`} aria-label="שם הקובץ" />
        <select value={folderId} onChange={(e) => setFolderId(e.target.value)} className={input} aria-label="העברה לתיקייה">
          <option value="">ללא תיקייה</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={16} className={`${input} leading-relaxed`} aria-label="תוכן" />
      <p className="text-xs text-muted">
        {KIND_LABEL[file.kind]} · {wordCount(text)} מילים · עודכן {new Date(file.updatedAt).toLocaleString("he-IL")}
      </p>
      <div className="flex flex-wrap gap-2">
        <button onClick={save} disabled={!dirty} className={btn.primary}>
          שמירה
        </button>
        <button onClick={() => { onClose(); go("studio"); }} className={btn.secondary}>
          <Sparkles className="size-4" /> לסטודיו
        </button>
        <span className="flex-1" />
        {confirm ? (
          <button
            onClick={async () => {
              await deleteAndNotify("files", file.id);
              toast("הקובץ נמחק", "info");
              onClose();
            }}
            className="rounded-xl bg-bad px-4 py-2 font-semibold text-white"
          >
            למחוק לצמיתות?
          </button>
        ) : (
          <button onClick={() => setConfirm(true)} className={`${btn.ghost} text-bad hover:bg-red-50 hover:text-bad`}>
            <Trash2 className="size-4" /> מחיקה
          </button>
        )}
      </div>
    </div>
  );
}
