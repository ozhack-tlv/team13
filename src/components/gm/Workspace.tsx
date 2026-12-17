"use client";

import {
  ArrowLeft,
  ChevronDown,
  Eraser,
  Highlighter as HighlighterIcon,
  Library,
  ListChecks,
  Loader2,
  PenLine,
  Quote,
  RotateCcw,
  ScanSearch,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Question, SkillId } from "@/data/gmasterData";
import { SKILLS } from "@/data/gmasterData";
import { answerText, gradeLocal, gradeWithAI, type AnswerInput, type GradeResult } from "@/lib/gm/grader";
import { emptyAnswer, useStore, type Highlight } from "@/lib/gm/store";
import { btn, Card, ProgressBar, ScoreRing, SectionTitle, STATUS_ICON, STATUS_STYLE, SubjectChip, SUBJECT_STYLE, Tag } from "./ui";

const BOX_LABELS = ["1. ציין / זהה", "2. הצג והסבר תיאורטית", "3. נמק וקשר לקטע המקור"];
const BOX_HINTS = [
  "כתבו במפורש את שם המושג / העיקרון / האמצעי.",
  "הגדירו את המושג במלואו, עם כל רכיביו – כאילו הבוחן לא מכיר אותו.",
  "צטטו מהקטע במירכאות והסבירו כיצד הציטוט מבטא את המושג.",
];

export function Workspace({ onOpenAi }: { onOpenAi: () => void }) {
  const { questions, activeId, openQuestion, go, data } = useStore();
  const q = questions.find((x) => x.id === activeId);

  if (!q) {
    const unsolved = questions.filter((x) => !data.attempts[x.id]?.result);
    const pool = unsolved.length ? unsolved : questions;
    return (
      <div>
        <SectionTitle kicker="סביבת פתרון" title="עוד לא נבחרה שאלה" sub="בחרו שאלה מהמאגר, או התחילו משאלה אקראית." />
        <div className="flex flex-wrap gap-3">
          <button onClick={() => go("bank")} className={btn.primary}>
            <Library className="size-4" /> למאגר השאלות
          </button>
          <button onClick={() => openQuestion(pool[Math.floor(Math.random() * pool.length)].id)} className={btn.secondary}>
            <Shuffle className="size-4" /> שאלה אקראית
          </button>
        </div>
      </div>
    );
  }
  return <Solver key={q.id} q={q} onOpenAi={onOpenAi} />;
}

type MobileTab = "question" | "answer" | "feedback";

function Solver({ q, onOpenAi }: { q: Question; onOpenAi: () => void }) {
  const { data, setAttempt, recordResult, ai, toast, questions, openQuestion, go, assignment } = useStore();
  const attempt = data.attempts[q.id];
  const [answer, setAnswer] = useState<AnswerInput>(attempt?.answer ?? emptyAnswer());
  const [highlights, setHighlights] = useState<Highlight[]>(attempt?.highlights ?? []);
  const [result, setResult] = useState<GradeResult | undefined>(attempt?.result);
  const [prevSkills, setPrevSkills] = useState<Partial<Record<SkillId, number>> | null>(null);
  const [grading, setGrading] = useState(false);
  const [tab, setTab] = useState<MobileTab>("question");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const isDesktop = useIsDesktop();

  // auto-save (debounced)
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      setAttempt(q.id, { answer, highlights });
      setSavedAt(Date.now());
    }, 500);
    return () => clearTimeout(t);
  }, [answer, highlights, q.id, setAttempt]);

  const setPart = (i: number, v: string) =>
    setAnswer((a) => {
      const parts = [...a.parts] as [string, string, string];
      parts[i] = v;
      return { ...a, parts };
    });

  const toggleMode = () =>
    setAnswer((a) => {
      if (a.mode === "guided") {
        const joined = a.parts.filter(Boolean).join("\n\n");
        return { ...a, mode: "free", free: a.free.trim() ? a.free : joined };
      }
      return { ...a, mode: "guided" };
    });

  const insertQuote = (text: string) => {
    const quote = `"${text}"`;
    if (answer.mode === "free") setAnswer((a) => ({ ...a, free: `${a.free}${a.free && !a.free.endsWith(" ") ? " " : ""}${quote}` }));
    else setPart(2, `${answer.parts[2]}${answer.parts[2] && !answer.parts[2].endsWith(" ") ? " " : ""}${quote}`);
    toast("הציטוט נוסף לתשובה", "info");
    setTab("answer");
  };

  const check = async () => {
    if (answerText(answer).trim().split(/\s+/).filter(Boolean).length < 3) {
      toast("כתבו תשובה לפני הבדיקה", "error");
      return;
    }
    setGrading(true);
    setPrevSkills({ ...data.skills });
    let r: GradeResult;
    const hl = highlights.map((h) => h.text);
    if (ai) {
      try {
        r = await gradeWithAI(q, answer, ai);
      } catch {
        toast("ה-AI לא הגיב – בדקנו עם הבודק המובנה", "error");
        r = gradeLocal(q, answer, hl);
      }
    } else {
      await new Promise((res) => setTimeout(res, 900));
      r = gradeLocal(q, answer, hl);
    }
    setAttempt(q.id, { answer, highlights });
    recordResult(q.id, r);
    setResult(r);
    setGrading(false);
    setTab("feedback");
    toast(`נבדק! ציון: ${r.score}/100`);
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const nextQuestion = () => {
    const ids = assignment?.ids.filter((id) => questions.some((x) => x.id === id));
    const list = ids && ids.includes(q.id) ? questions.filter((x) => ids.includes(x.id)) : questions;
    const idx = list.findIndex((x) => x.id === q.id);
    const rest = [...list.slice(idx + 1), ...list.slice(0, idx)];
    const next = rest.find((x) => !data.attempts[x.id]?.result) ?? rest[0];
    if (next) openQuestion(next.id);
  };

  const clear = () => {
    setAnswer(emptyAnswer());
    setHighlights([]);
    setResult(undefined);
    setConfirmClear(false);
    toast("התשובה נוקתה", "info");
  };

  const wordCount = answerText(answer).trim().split(/\s+/).filter(Boolean).length;

  const questionPane = (
    <div className="flex flex-col gap-4">
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <SubjectChip subject={q.subject} />
          <Tag>{q.year}</Tag>
          <Tag>{q.type}</Tag>
          <Tag>{q.points} נק׳</Tag>
        </div>
        <h2 className="mb-2 text-lg font-bold">{q.topic}</h2>
        <p className="text-[17px] leading-relaxed font-semibold">{q.prompt}</p>
        <div className="mt-4 rounded-xl bg-paper p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-muted">
            <ListChecks className="size-4" /> חלוקת הניקוד
          </p>
          <ul className="grid gap-1.5 text-sm sm:grid-cols-3">
            {q.rubric.map((s, i) => (
              <li key={i} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5">
                <span>
                  <b>{s.label}</b> · {s.title}
                </span>
                <span className="font-display font-bold text-brand">{s.points}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      {q.source && (
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">{q.sourceTitle ?? "קטע מקור"}</h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-marker-soft px-2.5 py-1 text-xs font-semibold">
              <HighlighterIcon className="size-3.5" /> סמנו משפט כדי להדגיש אותו כראיה
            </span>
          </div>
          <SourceHighlighter text={q.source} highlights={highlights} onChange={setHighlights} tint={SUBJECT_STYLE[q.subject].soft} />
          {highlights.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-bold text-muted">הראיות שסימנתם ({highlights.length})</p>
              <ul className="flex flex-col gap-1.5">
                {highlights.map((h) => (
                  <li key={`${h.start}-${h.end}`} className="flex items-center gap-2 rounded-lg border border-line bg-white p-2 text-sm">
                    <Quote className="size-3.5 shrink-0 text-warn" />
                    <span className="line-clamp-1 flex-1">{h.text}</span>
                    <button onClick={() => insertQuote(h.text)} className="shrink-0 rounded-md bg-brand-soft px-2 py-1 text-xs font-semibold text-brand hover:bg-brand hover:text-white">
                      הוסף לתשובה
                    </button>
                    <button
                      onClick={() => setHighlights((hs) => hs.filter((x) => x !== h))}
                      className="shrink-0 rounded-md p-1 text-muted hover:bg-red-50 hover:text-bad"
                      aria-label="הסרת סימון"
                    >
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      )}
    </div>
  );

  const answerPane = (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold">
          <PenLine className="size-5 text-brand" /> {answer.mode === "guided" ? "בונה התשובה" : "כתיבה חופשית"}
        </h3>
        <div className="grid grid-cols-2 rounded-xl border border-line bg-paper p-1 text-sm font-semibold">
          <button
            onClick={() => answer.mode !== "guided" && toggleMode()}
            className={`rounded-lg px-3 py-1 transition ${answer.mode === "guided" ? "bg-white text-brand shadow-sm" : "text-muted"}`}
          >
            מודרך
          </button>
          <button
            onClick={() => answer.mode !== "free" && toggleMode()}
            className={`rounded-lg px-3 py-1 transition ${answer.mode === "free" ? "bg-white text-brand shadow-sm" : "text-muted"}`}
          >
            כתיבה חופשית
          </button>
        </div>
      </div>

      {answer.mode === "guided" ? (
        <div className="flex flex-col gap-3">
          {BOX_LABELS.map((label, i) => (
            <div key={i}>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <label htmlFor={`box-${i}`} className="text-sm font-bold">
                  {label}
                </label>
                <span className="text-xs text-muted">{q.rubric[i]?.points ?? 0} נק׳</span>
              </div>
              <textarea
                id={`box-${i}`}
                value={answer.parts[i]}
                onChange={(e) => setPart(i, e.target.value)}
                placeholder={BOX_HINTS[i]}
                rows={i === 0 ? 2 : 4}
                className="w-full resize-y rounded-xl border border-line bg-white p-3 leading-relaxed outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </div>
          ))}
        </div>
      ) : (
        <textarea
          value={answer.free}
          onChange={(e) => setAnswer((a) => ({ ...a, free: e.target.value }))}
          placeholder="כתבו את התשובה המלאה כמו במחברת הבחינה…"
          rows={12}
          className="w-full resize-y rounded-xl border border-line bg-white p-3 leading-relaxed outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{wordCount} מילים</span>
        <span>{savedAt ? "✓ נשמר אוטומטית" : ""}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={check} disabled={grading} className={`${btn.primary} flex-1 py-3 text-lg`}>
          {grading ? <Loader2 className="size-5 animate-spin" /> : <ScanSearch className="size-5" />}
          {grading ? "בודק לפי המחוון…" : "בדוק תשובה"}
        </button>
        {!confirmClear ? (
          <button onClick={() => setConfirmClear(true)} className={btn.secondary} title="ניקוי התשובה">
            <Eraser className="size-4" />
          </button>
        ) : (
          <span className="flex items-center gap-1 rounded-xl bg-red-50 p-1 text-sm">
            <button onClick={clear} className="rounded-lg bg-bad px-3 py-2 font-semibold text-white">
              לנקות?
            </button>
            <button onClick={() => setConfirmClear(false)} className="rounded-lg px-2 py-2 text-muted">
              ביטול
            </button>
          </span>
        )}
      </div>
      <button onClick={onOpenAi} className="flex items-center justify-center gap-1.5 text-xs text-muted hover:text-brand">
        <Sparkles className="size-3.5" />
        {ai ? `הבדיקה מתבצעת עם ${ai.provider === "openai" ? "OpenAI" : "Gemini"} (${ai.model})` : "הבדיקה מתבצעת עם הבודק המובנה · חיבור AI אמיתי (אופציונלי)"}
      </button>
    </Card>
  );

  const feedbackPane = result ? (
    <div ref={resultRef} className="scroll-mt-32">
      <ResultPanel
        q={q}
        result={result}
        prevSkills={prevSkills}
        skills={data.skills}
        onRetry={() => {
          setTab("answer");
          if (isDesktop) window.scrollTo({ top: 0, behavior: "smooth" });
          toast("ערכו את התשובה ובדקו שוב", "info");
        }}
        onNext={nextQuestion}
        onMastery={() => go("mastery")}
      />
    </div>
  ) : null;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <button onClick={() => go(assignment?.ids.includes(q.id) ? "assignment" : "bank")} className={btn.ghost}>
          <ArrowLeft className="size-4 rotate-180" /> {assignment?.ids.includes(q.id) ? "חזרה למשימה" : "חזרה למאגר"}
        </button>
        <button onClick={nextQuestion} className={btn.ghost}>
          שאלה הבאה <ArrowLeft className="size-4" />
        </button>
      </div>

      {/* mobile tabs */}
      <div className={`sticky top-[112px] z-30 mb-4 grid grid-cols-3 rounded-xl border border-line bg-white p-1 text-sm font-semibold shadow-sm ${isDesktop ? "hidden" : ""}`}>
        {(
          [
            ["question", "השאלה"],
            ["answer", "התשובה"],
            ["feedback", "משוב"],
          ] as [MobileTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            disabled={id === "feedback" && !result}
            className={`rounded-lg py-2 transition disabled:opacity-40 ${tab === id ? "bg-brand text-white" : "text-muted"}`}
          >
            {label}
            {id === "feedback" && result ? ` · ${result.score}` : ""}
          </button>
        ))}
      </div>

      {isDesktop ? (
        <div className="grid grid-cols-2 gap-6">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] self-start overflow-y-auto pb-2">{questionPane}</div>
          <div className="flex flex-col gap-6">
            {answerPane}
            {feedbackPane}
          </div>
        </div>
      ) : (
        <div>
          {tab === "question" && (
            <div className="flex flex-col gap-4">
              {questionPane}
              <button onClick={() => setTab("answer")} className={btn.primary}>
                לכתיבת התשובה <ArrowLeft className="size-4" />
              </button>
            </div>
          )}
          {tab === "answer" && answerPane}
          {tab === "feedback" && feedbackPane}
        </div>
      )}
    </div>
  );
}

function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(min-width: 1024px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
}

// ---------- Source highlighter ----------

function SourceHighlighter({
  text,
  highlights,
  onChange,
  tint,
}: {
  text: string;
  highlights: Highlight[];
  onChange: (h: Highlight[]) => void;
  tint: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onSelect = useCallback(() => {
    const sel = window.getSelection();
    const el = ref.current;
    if (!sel || sel.isCollapsed || !el || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) return;
    const offset = (node: Node, off: number) => {
      const r = document.createRange();
      r.setStart(el, 0);
      r.setEnd(node, off);
      return r.toString().length;
    };
    let start = offset(range.startContainer, range.startOffset);
    let end = offset(range.endContainer, range.endOffset);
    if (start > end) [start, end] = [end, start];
    while (start < end && /\s/.test(text[start])) start++;
    while (end > start && /\s/.test(text[end - 1])) end--;
    sel.removeAllRanges();
    if (end - start < 2) return;
    // merge with overlapping highlights
    let s = start;
    let e = end;
    const rest = highlights.filter((h) => {
      if (h.end < s || h.start > e) return true;
      s = Math.min(s, h.start);
      e = Math.max(e, h.end);
      return false;
    });
    onChange([...rest, { start: s, end: e, text: text.slice(s, e) }].sort((a, b) => a.start - b.start));
  }, [highlights, onChange, text]);

  const segments: { t: string; h?: Highlight }[] = [];
  let pos = 0;
  for (const h of [...highlights].sort((a, b) => a.start - b.start)) {
    if (h.start > pos) segments.push({ t: text.slice(pos, h.start) });
    segments.push({ t: text.slice(h.start, h.end), h });
    pos = h.end;
  }
  if (pos < text.length) segments.push({ t: text.slice(pos) });

  return (
    <div
      ref={ref}
      onMouseUp={onSelect}
      onTouchEnd={() => setTimeout(onSelect, 10)}
      className={`whitespace-pre-line rounded-xl p-4 text-[17px] leading-loose ${tint}`}
    >
      {segments.map((s, i) =>
        s.h ? (
          <mark
            key={i}
            className="gm-mark"
            title="לחצו להסרת הסימון"
            onClick={() => onChange(highlights.filter((x) => x !== s.h))}
          >
            {s.t}
          </mark>
        ) : (
          <span key={i}>{s.t}</span>
        ),
      )}
    </div>
  );
}

// ---------- Result ----------

export function ResultPanel({
  q,
  result,
  prevSkills,
  skills,
  onRetry,
  onNext,
  onMastery,
}: {
  q: Question;
  result: GradeResult;
  prevSkills: Partial<Record<SkillId, number>> | null;
  skills: Partial<Record<SkillId, number>>;
  onRetry?: () => void;
  onNext?: () => void;
  onMastery?: () => void;
}) {
  const [showModel, setShowModel] = useState(false);
  const touched = SKILLS.filter((s) => result.skills[s.id] != null);
  const earned = result.steps.reduce((s, x) => s + x.earned, 0);
  const max = result.steps.reduce((s, x) => s + x.max, 0);

  return (
    <Card className="gm-enter flex flex-col gap-5 p-5">
      <div className="flex flex-wrap items-center gap-5">
        <ScoreRing score={result.score} />
        <div className="flex-1">
          <p className="text-xs font-semibold text-muted">
            {result.engine === "ai" ? "נבדק ע״י AI לפי המחוון" : "נבדק ע״י הבודק המובנה"} · {earned}/{max} נק׳ בשאלה
          </p>
          <p className="mt-1 font-display text-lg font-bold">{result.summary}</p>
        </div>
      </div>

      <ul className="flex flex-col gap-2">
        {result.steps.map((s, i) => (
          <li key={i} className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${STATUS_STYLE[s.status]}`}>
            <span className="text-base">{STATUS_ICON[s.status]}</span>
            <div className="flex-1">
              <p>
                <b>{s.label}</b> · {s.feedback}
              </p>
              {s.missing.length > 0 && s.status !== "ok" && (
                <p className="mt-1 flex flex-wrap gap-1">
                  {s.missing.slice(0, 4).map((m) => (
                    <span key={m} className="rounded-md bg-white/70 px-1.5 py-0.5 text-xs font-semibold">
                      {m}
                    </span>
                  ))}
                </p>
              )}
            </div>
            <span className="font-display font-bold">
              {s.earned}/{s.max}
            </span>
          </li>
        ))}
      </ul>

      {touched.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-bold">מפת השליטה עודכנה</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {touched.map((s) => {
              const before = prevSkills?.[s.id];
              const now = skills[s.id];
              const delta = before != null && now != null ? now - before : null;
              return (
                <div key={s.id} className="rounded-xl bg-paper p-2.5">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                    <span>{s.name}</span>
                    <span className={delta == null ? "text-brand" : delta >= 0 ? "text-ok" : "text-bad"}>
                      {delta == null ? "חדש" : `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}`} · {now ?? 0}
                    </span>
                  </div>
                  <ProgressBar value={now} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-line">
        <button
          onClick={() => setShowModel((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-start font-bold"
          aria-expanded={showModel}
        >
          תשובה לדוגמה ומחוון רשמי
          <ChevronDown className={`size-5 transition ${showModel ? "rotate-180" : ""}`} />
        </button>
        {showModel && (
          <div className="gm-enter border-t border-line px-4 py-3">
            <p className="whitespace-pre-line leading-relaxed">{q.modelAnswer}</p>
            <div className="mt-4 grid gap-2">
              {q.rubric.map((r, i) => (
                <div key={i} className="rounded-lg bg-paper p-2.5 text-sm">
                  <b>
                    {r.label} – {r.title} ({r.points} נק׳):
                  </b>{" "}
                  {r.keywords.map((k) => k.split("|")[0]).join(" · ")}
                  {r.needsQuote && " · ציטוט מהקטע"}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {(onRetry || onNext) && (
        <div className="flex flex-wrap gap-2">
          {onRetry && (
            <button onClick={onRetry} className={btn.secondary}>
              <RotateCcw className="size-4" /> לשפר ולבדוק שוב
            </button>
          )}
          {onNext && (
            <button onClick={onNext} className={btn.primary}>
              שאלה הבאה <ArrowLeft className="size-4" />
            </button>
          )}
          {onMastery && (
            <button onClick={onMastery} className={btn.ghost}>
              למפת השליטה
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
