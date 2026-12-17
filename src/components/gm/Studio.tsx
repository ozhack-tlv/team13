"use client";

import {
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Folder as FolderIcon,
  Layers,
  ListChecks,
  Loader2,
  Maximize2,
  Presentation,
  RotateCcw,
  RotateCw,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { wordCount } from "@/lib/gm/idb";
import { useStore } from "@/lib/gm/store";
import {
  aiFlashcards,
  aiQuiz,
  aiSlides,
  gradeShort,
  localFlashcards,
  localQuiz,
  localSlides,
  minWordsOk,
  type GenCard,
  type GenQuestion,
  type GenResult,
  type GenSlide,
  type StudySource,
} from "@/lib/gm/studioGen";
import { useSpace } from "@/lib/gm/useSpace";
import { FOLDER_COLORS } from "./MySpace";
import { STUDIO_PICK_KEY, type StudioPick } from "./StudioBar";
import { btn, Card, scoreColor, SectionTitle } from "./ui";

// event handlers only (kept outside components for the React purity lint)
const nowMs = () => Date.now();

type Gen = "cards" | "quiz" | "slides";

/** items chosen in the archive / personal space, with the action picked there */
function readPick(): StudioPick | null {
  try {
    const raw = sessionStorage.getItem(STUDIO_PICK_KEY);
    const pick = raw ? (JSON.parse(raw) as StudioPick) : null;
    return pick && Array.isArray(pick.ids) && pick.ids.length ? pick : null;
  } catch {
    return null;
  }
}
const RESULTS_KEY = "gmaster:studio:v1"; // storage key kept from the old name

interface Results {
  cards?: GenResult<GenCard>;
  quiz?: GenResult<GenQuestion>;
  slides?: GenResult<GenSlide>;
}

export function Studio() {
  const { ai, toast, go } = useStore();
  const { folders, files, exams, ready } = useSpace();
  const [pick] = useState(readPick);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(pick?.ids ?? []));
  const autoGen = useRef<Gen | null>(pick?.gen ?? null);
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<Gen | null>(null);
  const [results, setResults] = useState<Results>({});
  const [tab, setTab] = useState<Gen>(pick?.gen ?? "cards");
  const [useAi, setUseAi] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RESULTS_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore last generated results
      if (raw) setResults(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);
  const saveResults = (r: Results) => {
    setResults(r);
    try {
      localStorage.setItem(RESULTS_KEY, JSON.stringify(r));
    } catch {
      /* ignore */
    }
  };

  const allSources: StudySource[] = useMemo(
    () => [
      ...exams.map((e) => ({ id: `exam:${e.id}`, name: e.origin === "catalog" ? e.title : `בגרות ${e.season} ${e.year} – ${e.subject}`, kind: "exam" as const, text: `${e.examText}\n\n${e.solutionText}` })),
      ...files.map((f) => ({ id: `file:${f.id}`, name: f.name, kind: "file" as const, text: f.text })),
    ],
    [exams, files],
  );
  const chosen = allSources.filter((s) => selected.has(s.id));
  const words = chosen.reduce((t, s) => t + wordCount(s.text), 0);

  const toggle = (id: string) =>
    setSelected((cur) => {
      const n = new Set(cur);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const folderIds = (fid: string) => files.filter((f) => f.folderId === fid).map((f) => `file:${f.id}`);
  const toggleFolder = (fid: string) =>
    setSelected((cur) => {
      const ids = folderIds(fid);
      const all = ids.length > 0 && ids.every((id) => cur.has(id));
      const n = new Set(cur);
      ids.forEach((id) => (all ? n.delete(id) : n.add(id)));
      return n;
    });

  const generate = async (g: Gen) => {
    if (!chosen.length) {
      toast("בחרו לפחות מקור אחד מהרשימה", "error");
      return;
    }
    if (!minWordsOk(chosen)) {
      toast("החומר קצר מדי – בחרו מקורות עם לפחות כמה פסקאות", "error");
      return;
    }
    setBusy(g);
    setTab(g);
    const started = nowMs();
    let engine: "ai" | "local" = "local";
    let items: GenCard[] | GenQuestion[] | GenSlide[] = [];
    if (ai && useAi) {
      try {
        items = g === "cards" ? await aiFlashcards(chosen, ai) : g === "quiz" ? await aiQuiz(chosen, ai) : await aiSlides(chosen, ai);
        engine = "ai";
      } catch {
        toast("המודל לא הצליח, אז יצרנו עם המנוע המובנה", "error");
      }
    }
    if (engine === "local") {
      items = g === "cards" ? localFlashcards(chosen) : g === "quiz" ? localQuiz(chosen) : localSlides(chosen);
      const wait = 900 - (nowMs() - started);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }
    setBusy(null);
    if (items.length < 3) {
      toast("לא נמצא מספיק תוכן מובנה. נסו להוסיף מקורות עם הגדרות ומשפטים מלאים.", "error");
      return;
    }
    const res = { items, engine, createdAt: nowMs(), sourceNames: chosen.map((s) => s.name) };
    saveResults({ ...results, [g]: res } as Results);
    toast(g === "cards" ? `נוצרו ${items.length} כרטיסיות` : g === "quiz" ? `נוצר בוחן של ${items.length} שאלות` : `נוצרה מצגת של ${items.length} שקפים`);
  };

  // arrived from the action bar: create right away from the chosen items
  useEffect(() => {
    if (!ready || !autoGen.current) return;
    const g = autoGen.current;
    autoGen.current = null;
    sessionStorage.removeItem(STUDIO_PICK_KEY);
    void generate(g);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the saved sources have loaded
  }, [ready]);

  const noSources = ready && allSources.length === 0;

  return (
    <div>
      <SectionTitle
        kicker="סטודיו למידה"
        title="הופכים את החומרים שלכם לחומרי תרגול"
        sub="בחרו מקורות – בגרויות שמורות וקבצים מהמרחב – וצרו בלחיצה כרטיסיות, בוחן או מצגת שמבוססים רק עליהם."
      />

      {noSources ? (
        <Card className="grid place-items-center gap-3 p-10 text-center">
          <Layers className="size-12 text-brand" />
          <p className="font-semibold">עוד אין מקורות בסטודיו</p>
          <p className="max-w-md text-sm text-muted">העלו סיכומים וקבצים למרחב האישי, או שמרו בחינות מהארכיון – והם יופיעו כאן כמקורות.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button onClick={() => go("space")} className={btn.primary}>
              למרחב האישי
            </button>
            <button onClick={() => go("archive")} className={btn.secondary}>
              לארכיון הבגרויות
            </button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          {/* sources */}
          <Card className="h-fit p-4 lg:sticky lg:top-24">
            <h2 className="mb-1 font-bold">בחירת מקורות</h2>
            <p className="mb-3 text-xs text-muted">
              נבחרו {chosen.length} מקורות · {words.toLocaleString("he-IL")} מילים
            </p>
            <div className="max-h-[60vh] overflow-y-auto pe-1">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-muted">
                <BookMarked className="size-3.5" /> בגרויות שמורות מהארכיון
              </p>
              {exams.length === 0 ? (
                <p className="mb-3 text-xs text-muted">אין בחינות שמורות.</p>
              ) : (
                <ul className="mb-3 flex flex-col gap-1">
                  {allSources.filter((s) => s.kind === "exam").map((s) => (
                    <SourceRow key={s.id} checked={selected.has(s.id)} onChange={() => toggle(s.id)} label={s.name} words={wordCount(s.text)} />
                  ))}
                </ul>
              )}
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-muted">
                <FolderIcon className="size-3.5" /> קבצים ותיקיות מהמרחב האישי
              </p>
              {files.length === 0 && <p className="text-xs text-muted">אין קבצים במרחב.</p>}
              <ul className="flex flex-col gap-1">
                {folders.map((f) => {
                  const ids = folderIds(f.id);
                  if (!ids.length) return null;
                  const all = ids.every((id) => selected.has(id));
                  const some = ids.some((id) => selected.has(id));
                  const open = openFolders.has(f.id);
                  return (
                    <li key={f.id}>
                      <div className="flex items-center gap-1">
                        <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-paper">
                          <input
                            type="checkbox"
                            checked={all}
                            ref={(el) => {
                              if (el) el.indeterminate = some && !all;
                            }}
                            onChange={() => toggleFolder(f.id)}
                            className="size-4 accent-[var(--color-brand)]"
                          />
                          <span className={`size-2.5 rounded-full ${FOLDER_COLORS[f.color]?.dot}`} />
                          <span className="flex-1 truncate font-semibold">{f.name}</span>
                          <span className="text-xs text-muted">{ids.length}</span>
                        </label>
                        <button
                          onClick={() => setOpenFolders((cur) => { const n = new Set(cur); if (n.has(f.id)) n.delete(f.id); else n.add(f.id); return n; })}
                          className="rounded p-1 text-muted hover:bg-paper"
                          aria-label={open ? "סגירת תיקייה" : "פתיחת תיקייה"}
                        >
                          <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                      {open && (
                        <ul className="ms-5 flex flex-col gap-0.5 border-s border-line ps-2">
                          {files.filter((x) => x.folderId === f.id).map((x) => (
                            <SourceRow key={x.id} checked={selected.has(`file:${x.id}`)} onChange={() => toggle(`file:${x.id}`)} label={x.name} words={wordCount(x.text)} />
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
                {files.filter((x) => !folders.some((f) => f.id === x.folderId)).map((x) => (
                  <SourceRow key={x.id} checked={selected.has(`file:${x.id}`)} onChange={() => toggle(`file:${x.id}`)} label={x.name} words={wordCount(x.text)} />
                ))}
              </ul>
            </div>
            <div className="mt-3 flex gap-2 border-t border-line pt-3">
              <button onClick={() => setSelected(new Set(allSources.map((s) => s.id)))} className={`${btn.ghost} flex-1 text-xs`}>
                בחר הכל
              </button>
              <button onClick={() => setSelected(new Set())} className={`${btn.ghost} flex-1 text-xs`}>
                נקה
              </button>
            </div>
          </Card>

          {/* generators + output */}
          <div className="min-w-0">
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["cards", "1. כרטיסיות זיכרון", "8–12 כרטיסיות עם מקור לכל אחת", Layers],
                  ["quiz", "2. בוחן תרגול חכם", "5–8 שאלות אמריקאיות ופתוחות", ListChecks],
                  ["slides", "3. מצגת סיכום", "6–8 שקפים + מצב הצגה", Presentation],
                ] as [Gen, string, string, React.ElementType][]
              ).map(([g, title, sub, Icon]) => (
                <button
                  key={g}
                  onClick={() => generate(g)}
                  disabled={!!busy}
                  className="group rounded-xl border border-line bg-white p-4 text-start transition hover:border-brand disabled:opacity-60"
                >
                  <span className="mb-2 grid size-10 place-items-center rounded-xl bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white">
                    {busy === g ? <Loader2 className="size-5 animate-spin" /> : <Icon className="size-5" />}
                  </span>
                  <span className="block font-bold">{title}</span>
                  <span className="block text-xs text-muted">{sub}</span>
                </button>
              ))}
            </div>
            <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted">
              <Sparkles className="size-4" />
              {ai ? (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />
                  יצירה עם {ai.provider === "openai" ? "OpenAI" : "Gemini"} (אם ייכשל – המנוע המובנה)
                </label>
              ) : (
                <span>מנוע מובנה: חילוץ הגדרות ומושגי מפתח מהטקסט, בלי אינטרנט. אפשר לחבר מודל שפה דרך החשבון שלכם (השם למעלה).</span>
              )}
            </div>

            <div className="mb-3 flex gap-1 rounded-xl border border-line bg-white p-1 text-sm font-semibold">
              {(
                [
                  ["cards", "כרטיסיות"],
                  ["quiz", "בוחן"],
                  ["slides", "מצגת"],
                ] as [Gen, string][]
              ).map(([g, l]) => (
                <button key={g} onClick={() => setTab(g)} className={`flex-1 rounded-lg py-2 transition ${tab === g ? "bg-brand text-white" : "text-muted"}`}>
                  {l} {results[g] && "·"} {results[g]?.items.length ?? ""}
                </button>
              ))}
            </div>

            {busy === tab ? (
              <GenSkeleton kind={tab} />
            ) : !results[tab] ? (
              <Card className="grid place-items-center gap-2 border-dashed p-10 text-center text-muted">
                <Sparkles className="size-8 text-brand/60" />
                בחרו מקורות ולחצו על &quot;{tab === "cards" ? "כרטיסיות זיכרון" : tab === "quiz" ? "בוחן תרגול חכם" : "מצגת סיכום"}&quot;
              </Card>
            ) : (
              <>
                <p className="mb-3 text-xs text-muted">
                  {results[tab]!.engine === "ai" ? "נוצר ע״י AI" : "נוצר ע״י המנוע המובנה"} · {new Date(results[tab]!.createdAt).toLocaleString("he-IL")} · מקורות: {results[tab]!.sourceNames.slice(0, 3).join(", ")}
                  {results[tab]!.sourceNames.length > 3 && ` ועוד ${results[tab]!.sourceNames.length - 3}`}
                </p>
                {tab === "cards" && <CardsView cards={results.cards!.items} />}
                {tab === "quiz" && <QuizView key={results.quiz!.createdAt} questions={results.quiz!.items} />}
                {tab === "slides" && <SlidesView slides={results.slides!.items} />}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SourceRow({ checked, onChange, label, words }: { checked: boolean; onChange: () => void; label: string; words: number }) {
  return (
    <li>
      <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-paper">
        <input type="checkbox" checked={checked} onChange={onChange} className="size-4 accent-[var(--color-brand)]" />
        <FileText className="size-3.5 shrink-0 text-muted" />
        <span className="flex-1 truncate">{label}</span>
        <span className="text-[11px] text-muted">{words}</span>
      </label>
    </li>
  );
}

function GenSkeleton({ kind }: { kind: Gen }) {
  return (
    <div className={`grid animate-pulse gap-3 ${kind === "cards" ? "sm:grid-cols-2 xl:grid-cols-3" : ""}`} aria-label="יוצר…">
      {Array.from({ length: kind === "cards" ? 6 : 3 }, (_, i) => (
        <div key={i} className={`rounded-2xl bg-line/60 ${kind === "cards" ? "h-48" : "h-32"}`} />
      ))}
    </div>
  );
}

// ---------- flashcards ----------

function CardsView({ cards }: { cards: GenCard[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((c, i) => (
        <GenFlip key={i} card={c} />
      ))}
    </div>
  );
}

function GenFlip({ card }: { card: GenCard }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button onClick={() => setFlipped((f) => !f)} className="gm-flip h-52 text-start" aria-label={`כרטיסיה: ${card.front}`}>
      <div className={`gm-flip-inner relative size-full ${flipped ? "flipped" : ""}`}>
        <div className="gm-face absolute inset-0 flex flex-col rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold text-brand">מושג / שאלה</span>
          <span className="my-auto text-center font-display text-xl font-bold">{card.front}</span>
          <span className="flex items-center justify-center gap-1 text-xs text-muted">
            <RotateCw className="size-3.5" /> לחצו להפיכה
          </span>
        </div>
        <div className="gm-face gm-back absolute inset-0 flex flex-col gap-2 rounded-2xl border border-brand/30 bg-brand-soft p-5">
          <span className="text-xs font-semibold text-brand">הסבר מבוסס מקור</span>
          <p className="flex-1 overflow-y-auto text-sm leading-relaxed">{card.back}</p>
          <span className="flex items-center gap-1 self-start rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-muted">
            <FileText className="size-3" /> מקור: {card.source}
          </span>
        </div>
      </div>
    </button>
  );
}

// ---------- quiz ----------

function QuizView({ questions }: { questions: GenQuestion[] }) {
  const [answers, setAnswers] = useState<Record<number, number | string>>({});
  const [checked, setChecked] = useState(false);
  const scoreOf = (q: GenQuestion, i: number) =>
    q.type === "mcq" ? (answers[i] === q.correct ? 100 : 0) : gradeShort(String(answers[i] ?? ""), q);
  const total = Math.round(questions.reduce((t, q, i) => t + scoreOf(q, i), 0) / questions.length);

  return (
    <div className="flex flex-col gap-4">
      {questions.map((q, i) => {
        const s = scoreOf(q, i);
        const showMcq = q.type === "mcq" && answers[i] != null;
        return (
          <Card key={i} className="p-5">
            <p className="mb-3 font-semibold">
              <span className="me-2 rounded-md bg-brand-soft px-2 py-0.5 text-sm text-brand">{i + 1}</span>
              {q.question}
              <span className="ms-2 text-xs font-normal text-muted">{q.type === "mcq" ? "אמריקאית" : "שאלה פתוחה"}</span>
            </p>
            {q.type === "mcq" ? (
              <div className="grid gap-2">
                {q.options!.map((o, oi) => {
                  const picked = answers[i] === oi;
                  const correct = oi === q.correct;
                  return (
                    <button
                      key={oi}
                      disabled={showMcq}
                      onClick={() => setAnswers((a) => ({ ...a, [i]: oi }))}
                      className={`flex items-center gap-2 rounded-xl border p-3 text-start text-sm transition ${
                        showMcq ? (correct ? "border-ok bg-green-50" : picked ? "border-bad bg-red-50" : "border-line opacity-70") : "border-line hover:border-brand/40"
                      }`}
                    >
                      {showMcq && correct && <CheckCircle2 className="size-4 shrink-0 text-ok" />}
                      {showMcq && picked && !correct && <XCircle className="size-4 shrink-0 text-bad" />}
                      {o}
                    </button>
                  );
                })}
              </div>
            ) : (
              <textarea
                value={String(answers[i] ?? "")}
                onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))}
                disabled={checked}
                rows={3}
                placeholder="כתבו תשובה קצרה…"
                className="w-full rounded-xl border border-line p-3 leading-relaxed outline-none focus:border-brand"
              />
            )}
            {(showMcq || (q.type === "short" && checked)) && (
              <div className="gm-enter mt-3 rounded-xl bg-paper p-3 text-sm">
                {q.type === "short" && (
                  <p className={`mb-1 font-bold ${scoreColor(s)}`}>
                    ציון: {s}/100
                  </p>
                )}
                {q.type === "short" && q.modelAnswer && (
                  <p className="mb-1">
                    <b>תשובה לדוגמה:</b> {q.modelAnswer}
                  </p>
                )}
                <p className="text-muted">{q.explanation}</p>
                <p className="mt-1 text-xs font-semibold text-muted">מקור: {q.source}</p>
              </div>
            )}
          </Card>
        );
      })}
      <Card className="flex flex-wrap items-center gap-3 p-4">
        {checked ? (
          <>
            <span className={`font-display text-2xl font-bold ${scoreColor(total)}`}>{total}/100</span>
            <span className="flex-1 text-sm text-muted">ציון כולל בבוחן</span>
            <button onClick={() => { setAnswers({}); setChecked(false); }} className={btn.secondary}>
              <RotateCcw className="size-4" /> נסו שוב
            </button>
          </>
        ) : (
          <>
            <span className="flex-1 text-sm text-muted">שאלות אמריקאיות נבדקות מיד. שאלות פתוחות – בלחיצה על הכפתור.</span>
            <button onClick={() => setChecked(true)} className={btn.primary}>
              בדוק את כל התשובות
            </button>
          </>
        )}
      </Card>
    </div>
  );
}

// ---------- slides ----------

const SLIDE_BG: Record<NonNullable<GenSlide["kind"]>, string> = {
  title: "bg-brand text-white",
  content: "bg-white",
  definitions: "bg-marker-soft",
  question: "bg-paper",
  summary: "bg-brand-soft",
};

function SlideFace({ slide, index, total, big = false }: { slide: GenSlide; index: number; total: number; big?: boolean }) {
  const kind = slide.kind ?? (index === 0 ? "title" : "content");
  return (
    <div dir="rtl" className={`flex aspect-video w-full flex-col rounded-2xl border border-line p-[5%] ${SLIDE_BG[kind]}`}>
      <h3 className={`font-display font-bold ${big ? "text-[clamp(1.5rem,4vw,3.5rem)]" : "text-lg"} ${kind === "title" ? "my-auto text-center" : "mb-[3%]"}`}>
        {kind !== "title" && slide.title}
        {kind === "title" && slide.title}
      </h3>
      <ul className={`flex flex-col ${big ? "gap-[2%] text-[clamp(1rem,2.2vw,1.9rem)]" : "gap-1 text-xs"} ${kind === "title" ? "items-center text-center opacity-90" : ""}`}>
        {slide.bullets.map((b, i) => (
          <li key={i} className={kind === "title" ? "" : "flex gap-2"}>
            {kind !== "title" && <span className="mt-[0.55em] size-[0.4em] shrink-0 rounded-full bg-brand" />}
            <span>{b}</span>
          </li>
        ))}
      </ul>
      <span className={`mt-auto self-end ${big ? "text-base" : "text-[10px]"} opacity-60`}>
        {index + 1}/{total}
      </span>
    </div>
  );
}

function SlidesView({ slides }: { slides: GenSlide[] }) {
  const [present, setPresent] = useState<number | null>(null);
  const exportHtml = () => {
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const body = slides
      .map(
        (s, i) =>
          `<section class="${s.kind ?? "content"}"><h2>${esc(s.title)}</h2><ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul><span class="n">${i + 1}/${slides.length}</span></section>`,
      )
      .join("\n");
    const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>${esc(slides[0]?.title ?? "מצגת למידה")}</title><style>
body{margin:0;font-family:Heebo,Arial,sans-serif;background:#f8fafc;color:#0f172a}
section{width:960px;max-width:94vw;aspect-ratio:16/9;margin:24px auto;background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:48px;box-sizing:border-box;position:relative;page-break-after:always}
section.title{background:#2563eb;color:#fff;display:flex;flex-direction:column;justify-content:center;text-align:center}
section.definitions{background:#dbeafe}section.question{background:#f8fafc}section.summary{background:#eff6ff}
h2{font-size:36px;margin:0 0 24px}li{font-size:22px;margin:10px 0}.title ul{list-style:none;padding:0}.n{position:absolute;bottom:16px;left:24px;opacity:.5}
@media print{body{background:#fff}section{border:0;margin:0 auto}}
</style></head><body>${body}</body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "memukad-מצגת-למידה.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <button onClick={() => setPresent(0)} className={btn.primary}>
          <Maximize2 className="size-4" /> מצב הצגה
        </button>
        <button onClick={exportHtml} className={btn.secondary}>
          <Download className="size-4" /> ייצוא מצגת (HTML)
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {slides.map((s, i) => (
          <button key={i} onClick={() => setPresent(i)} className="text-start transition hover:scale-[1.01]" aria-label={`שקף ${i + 1}: ${s.title}`}>
            <SlideFace slide={s} index={i} total={slides.length} />
          </button>
        ))}
      </div>
      {present != null && <Presenter slides={slides} start={present} onClose={() => setPresent(null)} />}
    </div>
  );
}

function Presenter({ slides, start, onClose }: { slides: GenSlide[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const ref = useRef<HTMLDivElement>(null);
  const entered = useRef(false);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  const next = useCallback(() => setI((x) => Math.min(slides.length - 1, x + 1)), [slides.length]);
  const prev = useCallback(() => setI((x) => Math.max(0, x - 1)), []);
  const close = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    closeRef.current();
  }, []);

  useEffect(() => {
    ref.current?.requestFullscreen?.().catch(() => {});
    // leaving fullscreen (e.g. Esc) ends the presentation – only after we actually entered it
    const onFs = () => {
      if (document.fullscreenElement === ref.current) entered.current = true;
      else if (entered.current && !document.fullscreenElement) closeRef.current();
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // RTL deck: left arrow moves forward
      if (e.key === "ArrowLeft" || e.key === " " || e.key === "PageDown") next();
      else if (e.key === "ArrowRight" || e.key === "PageUp") prev();
      else if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, close]);

  return createPortal(
    <div ref={ref} className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-ink p-4 sm:p-10">
      <button onClick={close} className="absolute end-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="יציאה ממצב הצגה">
        <X className="size-6" />
      </button>
      <div key={i} className="gm-enter w-full max-w-6xl">
        <SlideFace slide={slides[i]} index={i} total={slides.length} big />
      </div>
      <div className="flex items-center gap-4 text-white">
        <button onClick={prev} disabled={i === 0} className="rounded-full bg-white/10 p-3 hover:bg-white/20 disabled:opacity-30" aria-label="השקף הקודם">
          <ChevronRight className="size-6" />
        </button>
        <div className="flex gap-1.5">
          {slides.map((_, k) => (
            <button key={k} onClick={() => setI(k)} className={`size-2.5 rounded-full ${k === i ? "bg-marker" : "bg-white/30"}`} aria-label={`שקף ${k + 1}`} />
          ))}
        </div>
        <button onClick={next} disabled={i === slides.length - 1} className="rounded-full bg-white/10 p-3 hover:bg-white/20 disabled:opacity-30" aria-label="השקף הבא">
          <ChevronLeft className="size-6" />
        </button>
      </div>
    </div>,
    document.body,
  );
}
