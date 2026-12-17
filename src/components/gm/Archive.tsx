"use client";

import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Download,
  ExternalLink,
  FileUp,
  Globe,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { QUESTIONS, SUBJECTS, type Question, type Subject } from "@/data/gmasterData";
import { ACCEPT, extractText } from "@/lib/gm/extract";
import { uid, wordCount, type SavedExam } from "@/lib/gm/idb";
import type { GevaIndex } from "@/lib/gm/schoolTypes";
import { useStore } from "@/lib/gm/store";
import { deleteAndNotify, saveAndNotify, useSpace } from "@/lib/gm/useSpace";
import { ProfileFilterBar } from "./Profile";
import { btn, Card, input, Modal, SectionTitle, SubjectChip, SUBJECT_STYLE, Tag } from "./ui";

// event handlers only (kept outside components for the React purity lint)
const nowMs = () => Date.now();

// ---------- local catalog: practice exams built from gmaster's own question bank ----------

interface CatalogExam {
  id: string;
  subject: Subject;
  title: string;
  year: string;
  season: string;
  questions: Question[];
}

function buildCatalog(): CatalogExam[] {
  const out: CatalogExam[] = [];
  for (const subject of SUBJECTS) {
    const qs = QUESTIONS.filter((q) => q.subject === subject);
    if (!qs.length) continue;
    const latest = qs.map((q) => q.year).sort((a, b) => (b.match(/\d+/)?.[0] ?? "").localeCompare(a.match(/\d+/)?.[0] ?? ""))[0];
    out.push({
      id: `catalog-${subject}`,
      subject,
      title: `מבחן תרגול בסגנון בגרות – ${subject}`,
      year: latest.match(/\d{4}/)?.[0] ?? "",
      season: latest.includes("קיץ") ? "קיץ" : "חורף",
      questions: qs,
    });
  }
  return out;
}

function examToText(e: CatalogExam): { examText: string; solutionText: string } {
  const examText = e.questions
    .map(
      (q, i) =>
        `שאלה ${i + 1} (${q.points} נקודות) – ${q.topic}\n${q.source ? `${q.sourceTitle ?? "קטע מקור"}:\n${q.source}\n\n` : ""}${q.prompt}`,
    )
    .join("\n\n――――――――――\n\n");
  const solutionText = e.questions
    .map(
      (q, i) =>
        `שאלה ${i + 1} – ${q.topic}\n\nמחוון:\n${q.rubric.map((r) => `• ${r.label} – ${r.title} (${r.points} נק׳): ${r.keywords.map((k) => k.split("|")[0]).join(", ")}`).join("\n")}\n\nתשובה לדוגמה:\n${q.modelAnswer}`,
    )
    .join("\n\n――――――――――\n\n");
  return { examText, solutionText };
}

const MINISTRY_ARCHIVE = "https://meyda.education.gov.il/sheeloney_bagrut/";

export function Archive() {
  const { filterSubjects, toast, go } = useStore();
  const { exams: saved, ready } = useSpace();
  const catalog = useMemo(() => buildCatalog(), []);
  const [viewing, setViewing] = useState<SavedExam | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [geva, setGeva] = useState<GevaIndex | null>(null);
  const [gevaLoading, setGevaLoading] = useState(false);

  const loadGeva = useCallback(
    async (fresh = false) => {
      setGevaLoading(true);
      try {
        const res = await fetch(`/api/yoel-geva${fresh ? "?fresh=1" : ""}`);
        setGeva(await res.json());
      } catch {
        toast("לא הצלחנו לטעון את הקישורים מיואל גבע", "error");
      }
      setGevaLoading(false);
    },
    [toast],
  );
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch the link index once on mount
    loadGeva();
  }, [loadGeva]);

  const visible = (subject: string) => !filterSubjects || filterSubjects.includes(subject) || subject === "כללי";
  const catalogShown = catalog.filter((e) => visible(e.subject));
  const savedIds = new Set(saved.map((s) => s.id));

  const saveCatalog = async (e: CatalogExam) => {
    const { examText, solutionText } = examToText(e);
    await saveAndNotify<SavedExam>("exams", {
      id: e.id,
      subject: e.subject,
      title: e.title,
      year: e.year,
      season: e.season,
      examText,
      solutionText,
      origin: "catalog",
      savedAt: nowMs(),
    });
    toast("נשמר במרחב – זמין גם בלי אינטרנט");
  };

  const openCatalog = (e: CatalogExam) => {
    const { examText, solutionText } = examToText(e);
    setViewing({ id: e.id, subject: e.subject, title: e.title, year: e.year, season: e.season, examText, solutionText, origin: "catalog", savedAt: 0 });
  };

  if (viewing) return <ExamViewer exam={viewing} onBack={() => setViewing(null)} isSaved={savedIds.has(viewing.id)} onSave={async () => {
    await saveAndNotify("exams", { ...viewing, savedAt: nowMs() });
    toast("נשמר במרחב – זמין גם בלי אינטרנט");
  }} />;

  return (
    <div>
      <SectionTitle
        kicker="ארכיון בגרויות"
        title="בחינות, פתרונות ושמירה לשימוש אופליין"
        sub="בחינות התרגול נשמרות במכשיר ונפתחות גם בלי אינטרנט. אפשר גם להעלות שאלון בגרות רשמי (PDF) ולשמור אותו כאן לצד הפתרון."
      />
      <ProfileFilterBar what="הארכיון" />

      {/* Saved */}
      <div className="mb-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <BookMarked className="size-5 text-brand" /> שמורות אצלי ({saved.length})
          </h2>
          <button onClick={() => setUploadOpen(true)} className={btn.primary}>
            <FileUp className="size-4" /> העלאת שאלון בגרות מקובץ
          </button>
        </div>
        {!ready ? (
          <div className="h-20 animate-pulse rounded-2xl bg-line/50" />
        ) : saved.length === 0 ? (
          <Card className="p-6 text-center text-muted">
            עוד לא שמרתם בחינות. לחצו &quot;שמור לשימוש אופליין&quot; על בחינה, או העלו שאלון PDF שהורדתם מאתר משרד החינוך.
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {saved.filter((e) => visible(e.subject)).map((e) => (
              <Card key={e.id} className="flex items-center gap-3 p-4">
                <WifiOff className="size-5 shrink-0 text-ok" aria-label="זמין אופליין" />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap gap-1.5">
                    <SubjectLabel subject={e.subject} />
                    <Tag>
                      {e.season} {e.year}
                    </Tag>
                    {e.questionnaire && <Tag>שאלון {e.questionnaire}</Tag>}
                  </div>
                  <p className="truncate font-semibold">{e.title}</p>
                  <p className="text-xs text-muted">{wordCount(e.examText)} מילים{e.solutionText ? " · כולל פתרון" : ""}</p>
                </div>
                <button onClick={() => setViewing(e)} className={`${btn.secondary} py-2 text-sm`}>
                  צפייה
                </button>
                <button
                  onClick={async () => {
                    await deleteAndNotify("exams", e.id);
                    toast("הבחינה הוסרה מהשמורות", "info");
                  }}
                  className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-bad"
                  aria-label="הסרה"
                >
                  <Trash2 className="size-4" />
                </button>
              </Card>
            ))}
          </div>
        )}
        {saved.length > 0 && (
          <button onClick={() => go("studio")} className={`${btn.ghost} mt-2`}>
            <Sparkles className="size-4" /> הפכו בחינות שמורות לכרטיסיות, בוחן ומצגת בסטודיו הלמידה
          </button>
        )}
      </div>

      {/* Catalog */}
      <h2 className="mb-1 text-xl font-bold">מבחני תרגול בסגנון בגרות</h2>
      <p className="mb-3 text-sm text-muted">חוברו ע״י gmaster משאלות המאגר, בפורמט ובמבנה של בחינת הבגרות, עם מחוון ותשובות לדוגמה.</p>
      {catalogShown.length === 0 ? (
        <Card className="mb-8 p-6 text-center text-muted">אין מבחני תרגול במקצועות שבפרופיל שלכם.</Card>
      ) : (
        <div className="mb-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {catalogShown.map((e) => {
            const isSaved = savedIds.has(e.id);
            return (
              <Card key={e.id} className="flex flex-col gap-3 p-5">
                <div className="flex flex-wrap gap-1.5">
                  <SubjectChip subject={e.subject} />
                  <Tag>
                    {e.season} {e.year}
                  </Tag>
                  <Tag>{e.questions.length} שאלות</Tag>
                  <Tag>{e.questions.reduce((s, q) => s + q.points, 0)} נק׳</Tag>
                </div>
                <h3 className="font-bold">{e.title}</h3>
                <ul className="flex-1 text-sm text-muted">
                  {e.questions.map((q) => (
                    <li key={q.id} className="truncate">
                      • {q.topic}
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2">
                  <button onClick={() => openCatalog(e)} className={`${btn.primary} flex-1 py-2 text-sm`}>
                    צפייה בבגרות
                  </button>
                  <button
                    onClick={() => (isSaved ? toast("הבחינה כבר שמורה במרחב", "info") : saveCatalog(e))}
                    className={`${btn.secondary} py-2 text-sm ${isSaved ? "text-ok" : ""}`}
                    title="שמור לשימוש אופליין / במרחב"
                  >
                    {isSaved ? <CheckCircle2 className="size-4" /> : <Download className="size-4" />}
                    {isSaved ? "שמור" : "שמור אופליין"}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* External sources */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-bold">
              <Globe className="size-5 text-brand" /> יואל גבע – עמודי בגרות ופתרונות
            </h2>
            <button onClick={() => loadGeva(true)} className={btn.ghost} disabled={gevaLoading} aria-label="רענון">
              <RefreshCw className={`size-4 ${gevaLoading ? "animate-spin" : ""}`} />
            </button>
          </div>
          {gevaLoading && !geva ? (
            <div className="flex animate-pulse flex-col gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-9 rounded-lg bg-line/60" />
              ))}
            </div>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {geva?.links.filter((l) => visible(l.subject)).map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm hover:border-brand/40 hover:bg-brand-soft/40">
                    <SubjectLabel subject={l.subject} />
                    <span className="flex-1 truncate font-semibold">{l.title}</span>
                    <ExternalLink className="size-4 shrink-0 text-muted" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted">
            הפתרונות של יואל גבע מוגנים בזכויות יוצרים ונפתחים באתר שלהם. הורדתם שאלון או פתרון לשימוש אישי? העלו אותו כאן כדי לשמור אותו במכשיר.
          </p>
        </Card>
        <Card className="p-5">
          <h2 className="mb-2 flex items-center gap-2 font-bold">
            <BookMarked className="size-5 text-brand" /> מאגר שאלוני הבגרות של משרד החינוך
          </h2>
          <p className="mb-3 text-sm text-muted">
            כל שאלוני הבגרות הרשמיים מהשנים האחרונות, לפי מקצוע, שנה ומועד. הורידו שאלון כ-PDF והעלו אותו לארכיון – הטקסט יחולץ וישמר אצלכם לשימוש אופליין ובסטודיו הלמידה.
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={MINISTRY_ARCHIVE} target="_blank" rel="noreferrer" className={btn.secondary}>
              <ExternalLink className="size-4" /> למאגר הרשמי
            </a>
            <button onClick={() => setUploadOpen(true)} className={btn.ghost}>
              <FileUp className="size-4" /> העלאת שאלון שהורדתי
            </button>
          </div>
        </Card>
      </div>

      <UploadExamModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
}

function SubjectLabel({ subject }: { subject: string }) {
  return (SUBJECTS as string[]).includes(subject) ? <SubjectChip subject={subject as Subject} /> : <Tag>{subject}</Tag>;
}

// ---------- viewer ----------

function ExamViewer({ exam, onBack, isSaved, onSave }: { exam: SavedExam; onBack: () => void; isSaved: boolean; onSave: () => void }) {
  const [pane, setPane] = useState<"exam" | "solution">("exam");
  const tint = (SUBJECTS as string[]).includes(exam.subject) ? SUBJECT_STYLE[exam.subject as Subject].soft : "bg-paper";
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button onClick={onBack} className={btn.ghost}>
          <ArrowRight className="size-4" /> חזרה לארכיון
        </button>
        {!isSaved && (
          <button onClick={onSave} className={btn.secondary}>
            <Download className="size-4" /> שמור לשימוש אופליין / במרחב
          </button>
        )}
      </div>
      <Card className="mb-4 flex flex-wrap items-center gap-2 p-4">
        <SubjectLabel subject={exam.subject} />
        <Tag>
          {exam.season} {exam.year}
        </Tag>
        {exam.questionnaire && <Tag>שאלון {exam.questionnaire}</Tag>}
        <h1 className="ms-1 text-lg font-bold">{exam.title}</h1>
      </Card>
      <div className="mb-3 grid grid-cols-2 rounded-xl border border-line bg-white p-1 font-semibold lg:hidden">
        {(["exam", "solution"] as const).map((p) => (
          <button key={p} onClick={() => setPane(p)} className={`rounded-lg py-2 ${pane === p ? "bg-brand text-white" : "text-muted"}`}>
            {p === "exam" ? "השאלון" : "פתרון רשמי"}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className={`p-5 ${pane === "exam" ? "" : "hidden lg:block"}`}>
          <h2 className="mb-3 font-bold">צפייה בבגרות</h2>
          <div className={`max-h-[70vh] overflow-y-auto whitespace-pre-line rounded-xl p-4 leading-loose ${tint}`}>{exam.examText}</div>
        </Card>
        <Card className={`p-5 ${pane === "solution" ? "" : "hidden lg:block"}`}>
          <h2 className="mb-3 font-bold">{exam.origin === "catalog" ? "פתרון ומחוון" : "פתרון רשמי"}</h2>
          {exam.solutionText ? (
            <div className="max-h-[70vh] overflow-y-auto whitespace-pre-line rounded-xl bg-paper p-4 leading-loose">{exam.solutionText}</div>
          ) : (
            <p className="rounded-xl bg-paper p-6 text-center text-muted">לא הועלה פתרון לבחינה הזו.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

// ---------- upload ----------

function UploadExamModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="העלאת שאלון בגרות" wide>
      <UploadExamForm onClose={onClose} />
    </Modal>
  );
}

function UploadExamForm({ onClose }: { onClose: () => void }) {
  const { toast, data } = useStore();
  const [subject, setSubject] = useState<string>(data.profile?.subjects[0] ?? "אזרחות");
  const [season, setSeason] = useState("קיץ");
  const [year, setYear] = useState(String(new Date().getFullYear() - 1));
  const [questionnaire, setQuestionnaire] = useState("");
  const [examFile, setExamFile] = useState<File | null>(null);
  const [solFile, setSolFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!examFile) {
      toast("בחרו קובץ של השאלון", "error");
      return;
    }
    setBusy(true);
    try {
      const exam = await extractText(examFile);
      const sol = solFile ? await extractText(solFile) : null;
      await saveAndNotify<SavedExam>("exams", {
        id: uid("exam"),
        subject,
        title: `בגרות ב${subject} – ${season} ${year}`,
        year,
        season,
        questionnaire: questionnaire.trim() || undefined,
        examText: exam.text,
        solutionText: sol?.text ?? "",
        origin: "upload",
        savedAt: nowMs(),
      });
      toast(`השאלון נשמר (${wordCount(exam.text)} מילים)`);
      onClose();
    } catch (e) {
      toast(e instanceof Error ? e.message : "לא הצלחנו לקרוא את הקובץ", "error");
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">מקצוע</span>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className={input}>
            {[...SUBJECTS, "גיאוגרפיה", "פסיכולוגיה/סוציולוגיה"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">מספר שאלון (אופציונלי)</span>
          <input value={questionnaire} onChange={(e) => setQuestionnaire(e.target.value)} dir="ltr" className={input} placeholder="מספר השאלון" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">מועד</span>
          <select value={season} onChange={(e) => setSeason(e.target.value)} className={input}>
            <option>קיץ</option>
            <option>חורף</option>
            <option>מועד מיוחד</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">שנה</span>
          <select value={year} onChange={(e) => setYear(e.target.value)} className={input}>
            {Array.from({ length: 7 }, (_, i) => String(2026 - i)).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      </div>
      <FilePick label="קובץ השאלון" file={examFile} onFile={setExamFile} />
      <FilePick label="קובץ הפתרון (אופציונלי)" file={solFile} onFile={setSolFile} />
      <button onClick={submit} disabled={busy} className={`${btn.primary} py-3`}>
        {busy ? <Loader2 className="size-5 animate-spin" /> : <FileUp className="size-5" />}
        {busy ? "מחלץ טקסט…" : "שמירה בארכיון"}
      </button>
    </div>
  );
}

function FilePick({ label, file, onFile }: { label: string; file: File | null; onFile: (f: File | null) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-line p-4 hover:border-brand/40">
      <FileUp className="size-6 text-brand" />
      <span className="flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-muted">{file ? file.name : "PDF, DOCX, TXT או MD"}</span>
      </span>
      <input type="file" accept={ACCEPT} className="hidden" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
    </label>
  );
}
