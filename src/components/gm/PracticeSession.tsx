"use client";

import { ArrowLeft, Bookmark, BookmarkCheck, Check, Lightbulb, RotateCcw, Sigma, Timer, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { FORMULA_SHEETS } from "@/data/exercises/formulas";
import type { Exercise } from "@/data/exercises/types";
import { checkAnswer, shuffle, type Session } from "@/lib/gm/practice";
import { EMPTY_PRACTICE, useStore } from "@/lib/gm/store";
import { RichText } from "./RichText";
import { btn, Card, input, Modal, Tag } from "./ui";

// kept outside the component for the React purity lint
const nowMs = () => Date.now();

interface Entry {
  answer: string;
  /** null = waiting for the student to compare with the solution */
  ok: boolean | null;
  /** the computer could not judge this answer, so the student may mark it */
  selfCheck: boolean;
  revealed: boolean;
}

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** One practice run: question after question without the app around it, then a summary */
export function PracticeSession({ session, pool, onExit, onRestart }: { session: Session; pool: Exercise[]; onExit: () => void; onRestart: (s: Session) => void }) {
  const { data, recordExercise, toggleBookmark } = useStore();
  const bookmarks = (data.practice ?? EMPTY_PRACTICE).bookmarks;
  const list = session.exercises;
  const [idx, setIdx] = useState(0);
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const [draft, setDraft] = useState("");
  const [hints, setHints] = useState(0);
  const [done, setDone] = useState(false);
  const [startedAt] = useState(nowMs);
  const [left, setLeft] = useState(session.seconds ?? 0);
  const [usedSeconds, setUsedSeconds] = useState(0);

  const finish = () => {
    setUsedSeconds(Math.round((nowMs() - startedAt) / 1000));
    setDone(true);
  };

  // exam clock
  useEffect(() => {
    if (!session.exam || !session.seconds || done) return;
    const end = startedAt + session.seconds * 1000;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.round((end - nowMs()) / 1000));
      setLeft(remaining);
      if (remaining === 0) {
        setUsedSeconds(session.seconds ?? 0);
        setDone(true);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [session.exam, session.seconds, startedAt, done]);

  // the page behind must not scroll while the session covers it
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const [sheetOpen, setSheetOpen] = useState(false);
  const ex = list[idx];
  const sheet = ex ? FORMULA_SHEETS[ex.subject] : undefined;
  const entry = ex ? entries[ex.id] : undefined;
  const last = idx === list.length - 1;

  const save = (id: string, e: Entry) => {
    setEntries((cur) => ({ ...cur, [id]: e }));
    if (e.ok !== null) recordExercise(id, e.ok);
  };

  const next = () => {
    setDraft("");
    setHints(0);
    if (last) finish();
    else setIdx(idx + 1);
  };

  const check = () => {
    const result = checkAnswer(ex, draft);
    if (session.exam) {
      // exam mode: no feedback now; an answer the computer cannot judge can be marked in the summary
      save(ex.id, { answer: draft, ok: result ?? false, selfCheck: result === null, revealed: false });
      next();
      return;
    }
    save(ex.id, { answer: draft, ok: result, selfCheck: result === null, revealed: false });
  };

  const reveal = () => save(ex.id, { answer: draft, ok: false, selfCheck: false, revealed: true });
  const selfMark = (ok: boolean) => save(ex.id, { ...entry!, ok });

  const body = done ? (
    <Summary
      session={session}
      entries={entries}
      usedSeconds={usedSeconds}
      pool={pool}
      onExit={onExit}
      onRestart={onRestart}
      onFlip={(id) => {
        const e = entries[id];
        if (e) save(id, { ...e, ok: true });
      }}
    />
  ) : !ex ? null : (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted">
        <span className="font-semibold text-ink">{ex.subject}</span>
        <span>·</span>
        <span>
          {ex.topic} · {ex.subtopic}
        </span>
        <span className="flex-1" />
        {sheet && (
          <button onClick={() => setSheetOpen(true)} className="flex items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 py-1 font-semibold text-ink hover:border-brand">
            <Sigma className="size-4 text-brand" /> דף נוסחאות
          </button>
        )}
        {ex.units && <Tag>{ex.units} יח״ל</Tag>}
        <Tag>{ex.difficulty}</Tag>
        {ex.generated && <Tag>נוצר ע״י מודל שפה</Tag>}
      </div>

      {sheet && (
        <Modal open={sheetOpen} onClose={() => setSheetOpen(false)} title={`דף נוסחאות · ${ex.subject}`} wide>
          <div className="flex flex-col gap-5">
            {sheet.map((sec) => (
              <section key={sec.title}>
                <h3 className="mb-2 text-sm font-semibold text-brand">{sec.title}</h3>
                <ul className="divide-y divide-line rounded-lg border border-line">
                  {sec.items.map((it) => (
                    <li key={it.name} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2">
                      <span className="text-sm text-muted">{it.name}</span>
                      <RichText inline text={"$\\displaystyle " + it.tex + "$"} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Modal>
      )}

      <Card className="p-5 sm:p-8">
        <div className="mb-6 flex items-start gap-3">
          <RichText text={ex.question} className="flex-1 text-lg" />
          <button
            onClick={() => toggleBookmark(ex.id)}
            aria-pressed={!!bookmarks[ex.id]}
            title="שמור לחזרה"
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold transition ${bookmarks[ex.id] ? "bg-brand-soft text-brand" : "text-muted hover:bg-paper"}`}
          >
            {bookmarks[ex.id] ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
            <span className="hidden sm:inline">{bookmarks[ex.id] ? "נשמר לחזרה" : "שמור לחזרה"}</span>
          </button>
        </div>

        {ex.type === "multiple_choice" ? (
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="אפשרויות תשובה">
            {(ex.options ?? []).map((o, i) => {
              const chosen = (entry ? entry.answer : draft) === o;
              const state = !entry ? (chosen ? "border-brand bg-brand-soft" : "border-line hover:border-brand") : o === ex.correctAnswer ? "border-ok bg-green-50" : chosen ? "border-bad bg-red-50" : "border-line opacity-70";
              return (
                <button key={i} role="radio" aria-checked={chosen} disabled={!!entry} onClick={() => setDraft(o)} className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-start transition ${state}`}>
                  <span className="mt-0.5 font-mono text-sm text-muted">{i + 1}</span>
                  <RichText inline text={o} className="flex-1" />
                </button>
              );
            })}
          </div>
        ) : (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">התשובה שלי</span>
            <textarea
              value={entry ? entry.answer : draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={!!entry}
              rows={3}
              dir="auto"
              className={input}
              placeholder="כתבו את התשובה הסופית"
            />
          </label>
        )}

        {/* hints */}
        {!session.exam && hints > 0 && (
          <div className="mt-5 flex flex-col gap-2">
            {ex.hints.slice(0, hints).map((h, i) => (
              <div key={i} className="rounded-lg border border-line bg-paper px-4 py-3 text-sm">
                <p className="mb-1 font-semibold">רמז {i + 1}</p>
                <RichText text={h} />
              </div>
            ))}
          </div>
        )}

        {/* feedback */}
        {entry && !session.exam && (
          <div className="mt-6 flex flex-col gap-4 border-t border-line pt-5">
            {entry.ok === null ? (
              <div className="rounded-lg border border-line bg-paper px-4 py-3">
                <p className="font-semibold">השוו את התשובה שלכם לפתרון</p>
                <p className="mb-3 text-sm text-muted">זו שאלה פתוחה, אז ההחלטה אם צדקתם היא שלכם.</p>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => selfMark(true)} className={btn.primary}>
                    <Check className="size-4" /> צדקתי
                  </button>
                  <button onClick={() => selfMark(false)} className={btn.secondary}>
                    <X className="size-4" /> טעיתי
                  </button>
                </div>
              </div>
            ) : (
              <p className={`rounded-lg px-4 py-3 font-semibold ${entry.ok ? "bg-green-50 text-ok" : "bg-red-50 text-bad"}`}>
                {entry.ok ? "תשובה נכונה" : entry.revealed ? "הפתרון הוצג, השאלה תחזור בחזרה על טעויות" : "תשובה שגויה, השאלה תחזור בחזרה על טעויות"}
              </p>
            )}
            <div>
              <p className="mb-1 text-sm font-semibold text-muted">התשובה הנכונה</p>
              <RichText text={ex.correctAnswer} className="font-semibold" />
            </div>
            <div>
              <p className="mb-1 text-sm font-semibold text-muted">פתרון מלא והסבר</p>
              <RichText text={ex.fullSolution} />
            </div>
          </div>
        )}

        {/* actions */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {!entry ? (
            <>
              <button onClick={check} disabled={!draft.trim()} className={btn.primary}>
                {session.exam ? (last ? "שמירה וסיום" : "שמירה והמשך") : "בדיקה"}
              </button>
              {session.exam ? (
                <button onClick={next} className={btn.ghost}>
                  דילוג
                </button>
              ) : hints < 2 ? (
                <button onClick={() => setHints(hints + 1)} className={btn.secondary}>
                  <Lightbulb className="size-4" /> רמז <span className="font-mono text-sm text-muted">{hints + 1}/2</span>
                </button>
              ) : (
                <button onClick={reveal} className={btn.secondary}>
                  הצג פתרון מלא
                </button>
              )}
            </>
          ) : (
            entry.ok !== null && (
              <button onClick={next} className={btn.primary}>
                {last ? "לסיכום" : "לשאלה הבאה"} <ArrowLeft className="size-4" />
              </button>
            )
          )}
        </div>
      </Card>
    </>
  );

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-paper" role="dialog" aria-modal="true" aria-label={session.title}>
      <div className="sticky top-0 z-10 border-b border-line bg-card">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center gap-4 px-4">
          <button onClick={onExit} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-muted hover:bg-paper hover:text-ink">
            <X className="size-4" /> יציאה
          </button>
          <span className="truncate font-semibold">{session.title}</span>
          <span className="flex-1" />
          {session.exam && !done && (
            <span className={`flex items-center gap-1.5 font-mono text-sm font-semibold ${left <= 60 ? "text-bad" : ""}`} aria-label="הזמן שנותר">
              <Timer className="size-4" /> {clock(left)}
            </span>
          )}
          {!done && (
            <span className="shrink-0 text-sm text-muted">
              שאלה <span className="font-mono text-ink">{idx + 1}</span> מתוך <span className="font-mono text-ink">{list.length}</span>
            </span>
          )}
        </div>
        <div className="h-1 bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={list.length} aria-valuenow={done ? list.length : idx}>
          <div className="h-full bg-brand transition-all" style={{ width: `${((done ? list.length : idx) / Math.max(1, list.length)) * 100}%` }} />
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl px-4 py-8">{body}</div>
    </div>,
    document.body,
  );
}

function Summary({
  session,
  entries,
  usedSeconds,
  pool,
  onExit,
  onRestart,
  onFlip,
}: {
  session: Session;
  entries: Record<string, Entry>;
  usedSeconds: number;
  pool: Exercise[];
  onExit: () => void;
  onRestart: (s: Session) => void;
  onFlip: (id: string) => void;
}) {
  const list = session.exercises;
  const right = list.filter((e) => entries[e.id]?.ok).length;
  const percent = list.length ? Math.round((right / list.length) * 100) : 0;

  const groups = useMemo(() => {
    const map = new Map<string, { subject: string; topic: string; subtopic: string; total: number; right: number }>();
    for (const e of list) {
      const key = `${e.subject}|${e.topic}|${e.subtopic}`;
      const g = map.get(key) ?? { subject: e.subject, topic: e.topic, subtopic: e.subtopic, total: 0, right: 0 };
      g.total++;
      if (entries[e.id]?.ok) g.right++;
      map.set(key, g);
    }
    return [...map.values()].sort((a, b) => a.right / a.total - b.right / b.total);
  }, [list, entries]);
  const weak = groups.filter((g) => g.right < g.total);

  const practiceWeak = () => {
    const keys = new Set(weak.map((g) => `${g.subject}|${g.topic}|${g.subtopic}`));
    const missed = list.filter((e) => !entries[e.id]?.ok);
    const seen = new Set(missed.map((e) => e.id));
    // the questions that went wrong, then other questions on the same subtopics (or at least the same topics)
    const sameSubtopic = shuffle(pool.filter((e) => !seen.has(e.id) && keys.has(`${e.subject}|${e.topic}|${e.subtopic}`)));
    sameSubtopic.forEach((e) => seen.add(e.id));
    const topics = new Set(weak.map((g) => `${g.subject}|${g.topic}`));
    const sameTopic = shuffle(pool.filter((e) => !seen.has(e.id) && topics.has(`${e.subject}|${e.topic}`)));
    onRestart({ mode: "weak", title: "תרגול נושאים חלשים", exercises: [...missed, ...sameSubtopic, ...sameTopic].slice(0, 8), exam: false });
  };

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-wrap items-center gap-x-10 gap-y-4 p-6 sm:p-8">
        <div className="min-w-48 flex-1">
          <p className="text-sm text-muted">{session.title} · סיכום</p>
          <h1 className="mt-1 text-2xl font-bold">{percent >= 85 ? "עבודה מצוינת" : percent >= 60 ? "התקדמות טובה" : "יש על מה לעבוד, וזה בסדר"}</h1>
        </div>
        <dl className="flex gap-8">
          <div>
            <dt className="text-xs text-muted">תשובות נכונות</dt>
            <dd className="font-mono text-3xl font-semibold">
              {right}/{list.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">דיוק</dt>
            <dd className={`font-mono text-3xl font-semibold ${percent >= 85 ? "text-ok" : percent >= 60 ? "text-warn" : "text-bad"}`}>{percent}%</dd>
          </div>
          {session.exam && (
            <div>
              <dt className="text-xs text-muted">זמן</dt>
              <dd className="font-mono text-3xl font-semibold">{clock(usedSeconds)}</dd>
            </div>
          )}
        </dl>
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold">דיוק לפי תת-נושא</h2>
        <ul className="flex flex-col gap-3">
          {groups.map((g) => (
            <li key={`${g.subject}|${g.topic}|${g.subtopic}`}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                <span>
                  <span className="font-semibold">{g.subtopic}</span> <span className="text-muted">· {g.topic}</span>
                </span>
                <span className="shrink-0 font-mono text-muted">
                  {g.right}/{g.total}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-line">
                <div className={`h-full rounded-full ${g.right === g.total ? "bg-ok" : g.right === 0 ? "bg-bad" : "bg-warn"}`} style={{ width: `${Math.max(4, (g.right / g.total) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-2">
          {weak.length > 0 && (
            <button onClick={practiceWeak} className={btn.primary}>
              <RotateCcw className="size-4" /> תרגל שוב נושאים חלשים
            </button>
          )}
          <button onClick={onExit} className={btn.secondary}>
            חזרה לתרגול
          </button>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-3 text-lg font-semibold">השאלות והפתרונות</h2>
        <ul className="divide-y divide-line">
          {list.map((e, i) => {
            const en = entries[e.id];
            return (
              <li key={e.id} className="py-3">
                <details>
                  <summary className="flex cursor-pointer items-center gap-3 text-sm">
                    <span className={`grid size-6 shrink-0 place-items-center rounded-full text-white ${en?.ok ? "bg-ok" : "bg-bad"}`}>{en?.ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}</span>
                    <span className="font-mono text-muted">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">
                      {e.subject} · {e.topic} · {e.subtopic}
                    </span>
                    {!en && <span className="shrink-0 text-xs text-muted">לא נענתה</span>}
                  </summary>
                  <div className="mt-3 flex flex-col gap-3 ps-9 text-sm">
                    <RichText text={e.question} />
                    {en?.answer && (
                      <div>
                        <p className="font-semibold text-muted">התשובה שלי</p>
                        <RichText text={en.answer} />
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-muted">התשובה הנכונה</p>
                      <RichText text={e.correctAnswer} />
                    </div>
                    <div>
                      <p className="font-semibold text-muted">פתרון מלא והסבר</p>
                      <RichText text={e.fullSolution} />
                    </div>
                    {en && !en.ok && en.selfCheck && (
                      <button onClick={() => onFlip(e.id)} className={`${btn.secondary} self-start px-3 py-1.5 text-sm`}>
                        <Check className="size-4" /> התשובה שלי נכונה
                      </button>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
