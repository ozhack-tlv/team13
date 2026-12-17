"use client";

import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  Globe,
  Loader2,
  RefreshCw,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { QUESTIONS, SUBJECTS, type Question, type Subject } from "@/data/gmasterData";
import { ACCEPT, extractText } from "@/lib/gm/extract";
import { uid, wordCount, type SavedExam, type SavedPdf } from "@/lib/gm/idb";
import type { GevaIndex, GevaSubject } from "@/lib/gm/schoolTypes";
import { useStore } from "@/lib/gm/store";
import { deleteAndNotify, saveAndNotify, useSpace } from "@/lib/gm/useSpace";
import { ProfileFilterBar } from "./Profile";
import { StudioBar } from "./StudioBar";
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

// ---------- real PDF files (shown from Yoel Geva's site, or from a copy kept on this device) ----------

interface PdfDoc {
  label: string;
  /** address of the file on Yoel Geva's site */
  url?: string;
  /** a file kept on this device that has no online source */
  local?: SavedPdf;
}

interface PdfItem {
  subject: string;
  title: string;
  meta: string;
  docs: PdfDoc[];
}

const formatSize = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)}MB` : `${Math.max(1, Math.round(bytes / 1024))}KB`);

// one object URL per stored file, reused for as long as the page is open
const blobUrls = new WeakMap<Blob, string>();
function blobUrl(blob: Blob): string {
  let url = blobUrls.get(blob);
  if (!url) {
    url = URL.createObjectURL(blob);
    blobUrls.set(blob, url);
  }
  return url;
}

const isPdfFile = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

const MINISTRY_ARCHIVE = "https://meyda.education.gov.il/sheeloney_bagrut/";

export function Archive() {
  const { filterSubjects, toast, go, path, goTo } = useStore();
  const { exams: saved, pdfs, ready } = useSpace();
  const [pdfItem, setPdfItem] = useState<PdfItem | null>(null);
  const catalog = useMemo(() => buildCatalog(), []);
  const [viewing, setViewing] = useState<SavedExam | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const togglePick = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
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

  // /archive/<subject>/<term>/<exam>[/<file number>] → that exam's own page
  const route = path.split("/").filter(Boolean).slice(1).map((x) => decodeURIComponent(x));
  if (route.length >= 3) {
    const base = `/archive/${route.slice(0, 3).map(encodeURIComponent).join("/")}`;
    const subject = geva?.subjects.find((x) => x.key === route[0]);
    const term = subject?.terms.find((t) => t.id === route[1]);
    const exam = term?.exams.find((e) => e.id === route[2]);
    if (!geva) return <div className="grid h-64 place-items-center text-muted">טוען את הבגרות…</div>;
    if (!subject || !term || !exam) {
      return (
        <Card className="mx-auto max-w-lg p-8 text-center">
          <p className="mb-4 font-semibold">לא מצאנו את הבגרות הזאת בארכיון.</p>
          <button onClick={() => go("archive")} className={btn.primary}>
            חזרה לארכיון
          </button>
        </Card>
      );
    }
    const index = Math.min(exam.docs.length - 1, Math.max(0, Number(route[3] ?? 1) - 1 || 0));
    return (
      <PdfViewer
        item={{
          subject: subject.subject,
          title: `בגרות ב${subject.subject} – ${term.title}`,
          meta: `${term.title} · שאלון ${exam.name}`,
          docs: exam.docs.map((d) => ({ label: d.label, url: d.url })),
        }}
        index={index}
        onIndex={(i) => goTo(`${base}/${i + 1}`, true)}
        pdfs={pdfs}
        onBack={() => go("archive")}
      />
    );
  }

  if (pdfItem) return <PdfViewer item={pdfItem} index={0} onIndex={() => {}} pdfs={pdfs} onBack={() => setPdfItem(null)} />;

  if (viewing) return <ExamViewer exam={viewing} onBack={() => setViewing(null)} isSaved={savedIds.has(viewing.id)} onSave={async () => {
    await saveAndNotify("exams", { ...viewing, savedAt: nowMs() });
    toast("נשמר במרחב – זמין גם בלי אינטרנט");
  }} />;

  return (
    <div>
      <SectionTitle
        kicker="ארכיון בגרויות"
        title="בחינות, פתרונות ושמירה לשימוש אופליין"
        sub="שאלוני הבגרות האמיתיים והפתרונות של יואל גבע נפתחים כאן כ-PDF, וכל קובץ אפשר לשמור במכשיר ולפתוח גם בלי אינטרנט."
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
              <Card key={e.id} className={`flex items-center gap-3 p-4 ${picked.includes(`exam:${e.id}`) ? "border-brand" : ""}`}>
                <input
                  type="checkbox"
                  checked={picked.includes(`exam:${e.id}`)}
                  onChange={() => togglePick(`exam:${e.id}`)}
                  aria-label={`בחירת ${e.title} ליצירת חומרי למידה`}
                  className="size-4 shrink-0 accent-[var(--color-brand)]"
                />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap gap-1.5">
                    <SubjectLabel subject={e.subject} />
                    <Tag>
                      {e.season} {e.year}
                    </Tag>
                    {e.questionnaire && <Tag>שאלון <span className="font-mono">{e.questionnaire}</span></Tag>}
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
        {pdfs.length > 0 && (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {pdfs.filter((f) => visible(f.subject)).map((f) => (
              <Card key={f.id} className="flex items-center gap-3 p-4">
                <FileText className="size-5 shrink-0 text-ok" aria-label="קובץ PDF שמור במכשיר" />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap gap-1.5">
                    <SubjectLabel subject={f.subject} />
                    <Tag>PDF · {formatSize(f.size)}</Tag>
                  </div>
                  <p className="truncate font-semibold">{f.title}</p>
                  <p className="truncate text-xs text-muted">
                    {f.meta} · {f.label}
                  </p>
                </div>
                <button
                  onClick={() => setPdfItem({ subject: f.subject, title: f.title, meta: f.meta, docs: [{ label: f.label, url: f.sourceUrl, local: f }] })}
                  className={`${btn.secondary} py-2 text-sm`}
                >
                  צפייה
                </button>
                <button
                  onClick={async () => {
                    await deleteAndNotify("pdfs", f.id);
                    toast("הקובץ הוסר מהמכשיר", "info");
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
        {saved.length > 0 && <p className="mt-2 text-xs text-muted">סמנו בחינות שמורות כדי ליצור מהן כרטיסיות, בוחן או מצגת.</p>}
        <StudioBar ids={picked.filter((id) => saved.some((e) => `exam:${e.id}` === id))} onClear={() => setPicked([])} />
      </div>

      {/* Real Bagrut exams from Yoel Geva */}
      <GevaBrowser geva={geva} loading={gevaLoading} onReload={() => loadGeva(true)} visible={visible} pdfs={pdfs} onOpen={(url) => goTo(url)} />

      {/* Catalog */}
      <h2 className="mb-1 text-xl font-bold">מבחני תרגול בסגנון בגרות</h2>
      <p className="mb-3 text-sm text-muted">חוברו משאלות המאגר, בפורמט ובמבנה של בחינת הבגרות, עם מחוון ותשובות לדוגמה.</p>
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
          <h2 className="mb-2 flex items-center gap-2 font-bold">
            <Globe className="size-5 text-brand" /> עוד עמודי בגרות באתר יואל גבע
          </h2>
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

// ---------- Yoel Geva: browse by subject and exam date ----------

function GevaBrowser({
  geva,
  loading,
  onReload,
  visible,
  pdfs,
  onOpen,
}: {
  geva: GevaIndex | null;
  loading: boolean;
  onReload: () => void;
  visible: (subject: string) => boolean;
  pdfs: SavedPdf[];
  /** open an exam's own page */
  onOpen: (url: string) => void;
}) {
  const subjects: GevaSubject[] = (geva?.subjects ?? []).filter((x) => visible(x.subject));
  const [picked, setPicked] = useState<string | null>(null);
  const [showAllTerms, setShowAllTerms] = useState(false);
  const current = subjects.find((x) => x.subject === picked) ?? subjects[0];
  const terms = current ? (showAllTerms ? current.terms : current.terms.slice(0, 4)) : [];
  const savedUrls = new Set(pdfs.map((f) => f.sourceUrl).filter(Boolean));

  return (
    <div className="mb-8">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <FileText className="size-5 text-brand" /> בחינות בגרות אמיתיות ופתרונות – יואל גבע
        </h2>
        <button onClick={onReload} className={btn.ghost} disabled={loading} aria-label="רענון הרשימה">
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>
      <p className="mb-3 text-sm text-muted">
        לכל בגרות יש עמוד משלה עם כתובת שאפשר לשתף. הקבצים מוצגים ישירות מהשרת של יואל גבע (הם שלהם, אנחנו רק מציגים), ובצפיין אפשר לשמור כל קובץ במכשיר.
        {geva?.from === "database" && " הרשימה נטענת ממסד הנתונים שלנו."}
      </p>

      {loading && !geva ? (
        <div className="flex animate-pulse flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-2xl bg-line/60" />
          ))}
        </div>
      ) : !current ? (
        <Card className="p-6 text-center text-muted">
          {geva && geva.subjects.length > 0
            ? "אין בחינות של יואל גבע במקצועות שבפרופיל שלכם. לחצו ״הצג הכל״ למעלה כדי לראות את כל המקצועות."
            : "לא הצלחנו לטעון כרגע את רשימת הבחינות מיואל גבע. נסו לרענן, או פתחו את האתר שלהם מהקישורים למטה."}
        </Card>
      ) : (
        <>
          <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
            {subjects.map((x) => (
              <button
                key={x.subject}
                onClick={() => {
                  setPicked(x.subject);
                  setShowAllTerms(false);
                }}
                aria-pressed={x.subject === current.subject}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  x.subject === current.subject ? "bg-brand text-white" : "bg-white text-muted ring-1 ring-line hover:text-brand"
                }`}
              >
                {x.subject} <span className="opacity-70">({x.terms.length})</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3">
            {terms.map((t) => (
              <Card key={t.title} className="p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="font-bold">{t.title}</h3>
                  <Tag>{t.exams.length} שאלונים</Tag>
                </div>
                {t.note && <p className="mb-2 rounded-lg bg-marker-soft px-3 py-1.5 text-xs">{t.note}</p>}
                <ul className="flex flex-col divide-y divide-line">
                  {t.exams.map((e, i) => (
                    <li key={`${e.name}-${i}`} className="flex flex-wrap items-center gap-2 py-2">
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold" dir="auto">
                        שאלון <span className="font-mono">{e.name}</span>
                      </span>
                      {e.docs.map((d, di) => (
                        <button
                          key={d.url}
                          onClick={() => onOpen(`/archive/${[current.key, t.id, e.id, String(di + 1)].map(encodeURIComponent).join("/")}`)}
                          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                            di === 0 ? "bg-brand text-white hover:brightness-110" : "bg-brand-soft text-brand hover:bg-brand hover:text-white"
                          }`}
                        >
                          {savedUrls.has(d.url) && <WifiOff className="size-3.5" aria-label="שמור במכשיר" />}
                          {d.label}
                        </button>
                      ))}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
          {current.terms.length > 4 && (
            <button onClick={() => setShowAllTerms(!showAllTerms)} className={`${btn.ghost} mt-2`}>
              {showAllTerms ? "הצגת המועדים האחרונים בלבד" : `הצגת כל ${current.terms.length} המועדים`}
            </button>
          )}
        </>
      )}
    </div>
  );
}

// ---------- PDF viewer ----------

function PdfViewer({
  item,
  index,
  onIndex,
  pdfs,
  onBack,
}: {
  item: PdfItem;
  index: number;
  onIndex: (i: number) => void;
  pdfs: SavedPdf[];
  onBack: () => void;
}) {
  const { toast } = useStore();
  const [busy, setBusy] = useState(false);
  const doc = item.docs[index] ?? item.docs[0];
  // the copy on this device wins: it also works without internet
  const local = pdfs.find((f) => (doc.url ? f.sourceUrl === doc.url : f.id === doc.local?.id)) ?? null;
  const src = local ? blobUrl(local.blob) : doc.url;

  const saveLocal = async (file: File | undefined) => {
    if (!file) return;
    if (!isPdfFile(file)) {
      toast("אפשר לשמור כאן רק קובצי PDF", "error");
      return;
    }
    setBusy(true);
    try {
      await saveAndNotify<SavedPdf>("pdfs", {
        id: uid("pdf"),
        subject: item.subject,
        title: item.title,
        meta: item.meta,
        label: doc.label,
        sourceUrl: doc.url,
        fileName: file.name,
        size: file.size,
        blob: file,
        savedAt: nowMs(),
      });
      toast("הקובץ נשמר במכשיר – ייפתח מעכשיו גם בלי אינטרנט");
    } catch {
      toast("לא הצלחנו לשמור את הקובץ במכשיר", "error");
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button onClick={onBack} className={btn.ghost}>
          <ArrowRight className="size-4" /> חזרה לארכיון
        </button>
        <div className="flex flex-wrap items-center gap-2">
          {doc.url && (
            <a href={doc.url} target="_blank" rel="noreferrer" className={btn.secondary}>
              <ExternalLink className="size-4" /> פתיחה באתר יואל גבע
            </a>
          )}
          {local ? (
            <span className="flex items-center gap-1.5 rounded-xl bg-green-50 px-3 py-2 text-sm font-semibold text-ok">
              <WifiOff className="size-4" /> שמור במכשיר ({formatSize(local.size)})
            </span>
          ) : (
            <label className={`${btn.primary} cursor-pointer`}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              שמירה במכשיר
              <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => saveLocal(e.target.files?.[0])} />
            </label>
          )}
        </div>
      </div>

      <Card className="mb-3 flex flex-wrap items-center gap-2 p-4">
        <SubjectLabel subject={item.subject} />
        <Tag>{item.meta}</Tag>
        <h1 className="ms-1 text-lg font-bold">{item.title}</h1>
      </Card>

      {item.docs.length > 1 && (
        <div className="mb-3 flex gap-1 rounded-xl border border-line bg-white p-1 font-semibold">
          {item.docs.map((d, i) => (
            <button key={`${d.label}-${i}`} onClick={() => onIndex(i)} className={`flex-1 rounded-lg px-2 py-2 text-sm ${i === index ? "bg-brand text-white" : "text-muted hover:text-brand"}`}>
              {d.label}
            </button>
          ))}
        </div>
      )}

      {src ? (
        <iframe key={src} src={src} title={`${item.title} – ${doc.label}`} className="h-[78vh] w-full rounded-2xl border border-line bg-white" />
      ) : (
        <Card className="p-8 text-center text-muted">הקובץ הזה כבר לא שמור במכשיר.</Card>
      )}

      <p className="mt-3 text-xs text-muted">
        {local
          ? "מוצג העותק ששמרתם במכשיר הזה. הוא לא עולה לשום שרת, ונשאר רק אצלכם."
          : "הקובץ מוצג ישירות מהאתר של יואל גבע ושייך להם. כדי לשמור אותו במכשיר: הורידו אותו בכפתור ההורדה של הצפיין, ואז לחצו ״שמירה במכשיר״ ובחרו את הקובץ שירד. לא נפתח? לחצו ״פתיחה באתר יואל גבע״."}
      </p>
    </div>
  );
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
        {exam.questionnaire && <Tag>שאלון <span className="font-mono">{exam.questionnaire}</span></Tag>}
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
      // keep the original PDF files too, so the real pages can be viewed offline
      const title = `בגרות ב${subject} – ${season} ${year}`;
      const meta = `${season} ${year}${questionnaire.trim() ? ` · שאלון ${questionnaire.trim()}` : ""}`;
      for (const [file, label] of [[examFile, "השאלון"], [solFile, "הפתרון"]] as const) {
        if (!file || !isPdfFile(file)) continue;
        await saveAndNotify<SavedPdf>("pdfs", { id: uid("pdf"), subject, title, meta, label, fileName: file.name, size: file.size, blob: file, savedAt: nowMs() });
      }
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
