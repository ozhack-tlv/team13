"use client";

import {
  Bookmark,
  Crosshair,
  Layers,
  ListChecks,
  Loader2,
  RotateCcw,
  Sparkles,
  Timer,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  DIFFICULTIES,
  EXERCISES,
  EXERCISE_SUBJECTS,
  type Difficulty,
  type Exercise,
  type ExerciseSubject,
  type Flashcard,
} from "@/data/exercises";
import { FLASHCARDS } from "@/data/exercises/flashcards";
import { extractText } from "@/lib/gm/extract";
import {
  generateCardsFromSources,
  generateCardsFromTopic,
  generateFromText,
  generateWithModel,
  GRADE_TO_EXERCISE,
  marathonSession,
  MARATHON_COUNT,
  mistakesOf,
  pick,
  poolFor,
  subjectStats,
  type GenerateRequest,
  type Session,
} from "@/lib/gm/practice";
import { EMPTY_PRACTICE, useStore } from "@/lib/gm/store";
import type { StudySource } from "@/lib/gm/studioGen";
import { useSpace } from "@/lib/gm/useSpace";
import { useAccount } from "./Account";
import { FlashcardLobby } from "./Flashcards";
import { FlashcardSession, type Deck } from "./FlashcardSession";
import { PracticeSession } from "./PracticeSession";
import { ProfileFilterBar } from "./Profile";
import { btn, Card, input, Modal, SectionTitle } from "./ui";

type Mode = "topic" | "quick" | "marathon" | "mistakes";
type Tab = "quiz" | "cards";

const TABS: { id: Tab; title: string; icon: React.ElementType }[] = [
  { id: "quiz", title: "חידונים ושאלות תרגול", icon: ListChecks },
  { id: "cards", title: "כרטיסיות לימוד", icon: Layers },
];

const MODES: {
  id: Mode;
  title: string;
  text: string;
  icon: React.ElementType;
}[] = [
  {
    id: "topic",
    title: "תרגול ממוקד",
    text: "בוחרים מקצוע, נושא ורמת קושי.",
    icon: Crosshair,
  },
  {
    id: "quick",
    title: "אימון מהיר",
    text: "5 שאלות מעורבות מהמקצועות שלכם.",
    icon: Zap,
  },
  {
    id: "marathon",
    title: "מרתון בגרות",
    text: `מצב מבחן: ${MARATHON_COUNT} שאלות ברמת בגרות, עם שעון.`,
    icon: Timer,
  },
  {
    id: "mistakes",
    title: "חזרה על טעויות",
    text: "שאלות שטעיתם בהן, עד שהן נפתרות נכון.",
    icon: RotateCcw,
  },
];

/** The practice lobby: subjects, progress and the four ways to practise */
export function Practice() {
  const { data } = useStore();
  const practice = data.practice ?? EMPTY_PRACTICE;
  const all = useMemo(
    () => [...EXERCISES, ...practice.generated],
    [practice.generated],
  );
  const pool = useMemo(
    () => poolFor(all, data.profile, data.showAll),
    [all, data.profile, data.showAll],
  );
  const stats = useMemo(
    () => subjectStats(pool, practice.results),
    [pool, practice.results],
  );
  const subjects = EXERCISE_SUBJECTS.filter((s) =>
    stats.some((x) => x.subject === s),
  );
  const mistakes = useMemo(
    () => mistakesOf(all, practice.results),
    [all, practice.results],
  );
  const bookmarked = all.filter((e) => practice.bookmarks[e.id]);

  const allCards = useMemo(
    () => [...FLASHCARDS, ...(practice.generatedCards ?? [])],
    [practice.generatedCards],
  );
  const cardPool = useMemo(
    () => poolFor(allCards, data.profile, data.showAll),
    [allCards, data.profile, data.showAll],
  );

  const [tab, setTab] = useState<Tab>("quiz");
  const [deckRun, setDeckRun] = useState<{ deck: Deck; key: number } | null>(
    null,
  );
  const [mode, setMode] = useState<Mode>("topic");
  const [subject, setSubject] = useState<ExerciseSubject | "all">("all");
  const [topic, setTopic] = useState("all");
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [run, setRun] = useState<{ session: Session; key: number } | null>(
    null,
  );
  const [genOpen, setGenOpen] = useState(false);

  const start = (session: Session) =>
    session.exercises.length > 0 &&
    setRun({ session, key: (run?.key ?? 0) + 1 });

  const startDeck = (deck: Deck) =>
    deck.cards.length > 0 && setDeckRun({ deck, key: (deckRun?.key ?? 0) + 1 });

  const inSubject = pool.filter(
    (e) => subject === "all" || e.subject === subject,
  );
  const topics = Array.from(new Set(inSubject.map((e) => e.topic)));
  const matching = inSubject.filter(
    (e) =>
      (topic === "all" || e.topic === topic) &&
      (difficulty === "all" || e.difficulty === difficulty),
  );

  const chooseSubject = (s: ExerciseSubject | "all") => {
    setSubject(s);
    setTopic("all");
  };

  const begin = () => {
    if (mode === "topic") {
      const name = [
        subject === "all" ? "כל המקצועות" : subject,
        topic === "all" ? null : topic,
      ]
        .filter(Boolean)
        .join(" · ");
      start({
        mode: "topic",
        title: `תרגול ממוקד · ${name}`,
        exercises: pick(matching, practice.results, 12),
        exam: false,
      });
    } else if (mode === "quick") {
      start({
        mode: "quick",
        title: "אימון מהיר",
        exercises: pick(inSubject, practice.results, 5),
        exam: false,
      });
    } else if (mode === "marathon") {
      start(marathonSession(pool, practice.results, subject));
    } else {
      start({
        mode: "mistakes",
        title: "חזרה על טעויות",
        exercises: mistakes.slice(0, 15),
        exam: false,
      });
    }
  };

  const count =
    mode === "topic"
      ? Math.min(12, matching.length)
      : mode === "quick"
        ? Math.min(5, inSubject.length)
        : mode === "marathon"
          ? marathonCount(inSubject)
          : Math.min(15, mistakes.length);

  return (
    <div>
      <SectionTitle
        kicker="תרגול"
        title="חידונים וכרטיסיות לבגרות, לפי המקצועות שלכם"
        sub="שאלות עם רמזים ופתרון מלא, וכרטיסיות לשינון מושגים. מה שלא ידעתם חוזר עד שיודעים."
      />
      <ProfileFilterBar what="מאגר התרגילים והכרטיסיות" />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div
          className="grid flex-1 grid-cols-2 rounded-lg border border-line bg-card p-1 text-sm font-semibold sm:max-w-md"
          role="tablist"
          aria-label="סוג התרגול"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 transition ${tab === t.id ? "bg-brand text-white" : "text-muted hover:text-ink"}`}
            >
              <t.icon className="size-4" /> {t.title}
            </button>
          ))}
        </div>
        <button onClick={() => setGenOpen(true)} className={btn.secondary}>
          <Sparkles className="size-4" /> צור חידון או כרטיסיות מהחומר שלי
        </button>
      </div>

      {tab === "cards" && (
        <FlashcardLobby pool={cardPool} onStart={startDeck} />
      )}

      {tab === "quiz" && (
        <>
          {/* modes */}
          <div
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            role="tablist"
            aria-label="מצב תרגול"
          >
            {MODES.map((m) => {
              const on = mode === m.id;
              return (
                <button
                  key={m.id}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setMode(m.id)}
                  className={`rounded-xl border bg-card p-4 text-start transition ${on ? "border-brand ring-1 ring-brand" : "border-line hover:border-brand"}`}
                >
                  <m.icon
                    className={`mb-2 size-5 ${on ? "text-brand" : "text-muted"}`}
                  />
                  <span className="flex items-center gap-2 font-semibold">
                    {m.title}
                    {m.id === "mistakes" && mistakes.length > 0 && (
                      <span className="rounded-md bg-brand-soft px-1.5 py-0.5 font-mono text-xs text-brand">
                        {mistakes.length}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted">
                    {m.text}
                  </span>
                </button>
              );
            })}
          </div>

          {/* setup of the chosen mode */}
          <Card className="mt-4 flex flex-wrap items-end gap-3 p-5">
            {mode === "mistakes" ? (
              <p className="min-w-56 flex-1 text-sm text-muted">
                {mistakes.length
                  ? `יש ${mistakes.length} שאלות שמחכות לחזרה. שאלה יוצאת מהרשימה כשפותרים אותה נכון.`
                  : "אין כרגע שאלות לחזרה. שאלה שתטעו בה תופיע כאן."}
              </p>
            ) : (
              <>
                <Field label="מקצוע">
                  <select
                    value={subject}
                    onChange={(e) =>
                      chooseSubject(e.target.value as ExerciseSubject | "all")
                    }
                    className={input}
                  >
                    <option value="all">כל המקצועות</option>
                    {subjects.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
                {mode === "topic" && (
                  <>
                    <Field label="נושא">
                      <select
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className={input}
                      >
                        <option value="all">כל הנושאים</option>
                        {topics.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="רמת קושי">
                      <select
                        value={difficulty}
                        onChange={(e) =>
                          setDifficulty(e.target.value as Difficulty | "all")
                        }
                        className={input}
                      >
                        <option value="all">כל הרמות</option>
                        {DIFFICULTIES.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </>
                )}
                <span className="flex-1" />
              </>
            )}
            <button
              onClick={begin}
              disabled={count === 0}
              className={`${btn.primary} px-6`}
            >
              התחלה
              {count > 0 && (
                <span className="font-mono text-sm opacity-80">· {count}</span>
              )}
            </button>
            {mode === "topic" && matching.length === 0 && (
              <p className="w-full text-sm text-muted">
                אין תרגילים שמתאימים לסינון הזה. נסו נושא או רמה אחרים.
              </p>
            )}
          </Card>

          {/* subjects */}
          <h2 className="mt-10 mb-3 text-lg font-semibold">המקצועות שלי</h2>
          {stats.length === 0 ? (
            <Card className="p-6 text-sm text-muted">
              אין תרגילים במקצועות שבפרופיל. אפשר להוסיף מקצועות דרך החשבון (השם
              למעלה), או ללחוץ ״הצג הכל״.
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map((s) => {
                const st = stats.find((x) => x.subject === s)!;
                return (
                  <button
                    key={s}
                    onClick={() => {
                      chooseSubject(s);
                      setMode("topic");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`rounded-xl border bg-card p-5 text-start transition hover:border-brand ${subject === s ? "border-brand" : "border-line"}`}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-lg font-semibold">{s}</span>
                      <span className="font-mono text-sm text-muted">
                        {Math.round((st.done / st.total) * 100)}%
                      </span>
                    </span>
                    <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-line">
                      <span
                        className="block h-full rounded-full bg-brand"
                        style={{ width: `${(st.done / st.total) * 100}%` }}
                      />
                    </span>
                    <span className="mt-2 block text-sm text-muted">
                      הושלמו {st.done} מתוך {st.total} תרגילים
                    </span>
                    {st.weakTopics.length > 0 && (
                      <span className="mt-3 flex flex-wrap gap-1.5">
                        {st.weakTopics.map((t) => (
                          <span
                            key={t}
                            className="rounded-md border border-warn/30 bg-amber-50 px-2 py-0.5 text-xs text-warn"
                          >
                            לחיזוק: {t}
                          </span>
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {bookmarked.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                onClick={() =>
                  start({
                    mode: "bookmarks",
                    title: "תרגילים ששמרתי לחזרה",
                    exercises: bookmarked,
                    exam: false,
                  })
                }
                className={btn.secondary}
              >
                <Bookmark className="size-4" /> שמורים לחזרה{" "}
                <span className="font-mono text-sm text-muted">
                  {bookmarked.length}
                </span>
              </button>
            </div>
          )}
        </>
      )}

      <Modal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="צור חידון או כרטיסיות מהחומר שלי"
        wide
      >
        <GenerateForm
          key={tab}
          initialKind={tab === "cards" ? "cards" : "quiz"}
          subjects={subjects.length ? subjects : EXERCISE_SUBJECTS}
          pool={pool}
          initialSubject={subject === "all" ? undefined : subject}
          initialTopic={topic === "all" ? undefined : topic}
          onDone={(list, title) => {
            setGenOpen(false);
            start({ mode: "generated", title, exercises: list, exam: false });
          }}
          onCards={(cards, title) => {
            setGenOpen(false);
            setTab("cards");
            startDeck({ title, cards });
          }}
        />
      </Modal>

      {deckRun && (
        <FlashcardSession
          key={`deck-${deckRun.key}`}
          deck={deckRun.deck}
          onExit={() => setDeckRun(null)}
          onRestart={startDeck}
        />
      )}

      {run && (
        <PracticeSession
          key={run.key}
          session={run.session}
          pool={pool}
          onExit={() => setRun(null)}
          onRestart={start}
        />
      )}
    </div>
  );
}

const marathonCount = (list: Exercise[]) =>
  Math.min(MARATHON_COUNT, list.filter((e) => e.difficulty !== "בסיסי").length);

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-w-40 flex-1 flex-col gap-1">
      <span className="text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}

type Source = "topic" | "exam" | "files";
type Kind = "quiz" | "cards";

function GenerateForm({
  subjects,
  pool,
  initialSubject,
  initialTopic,
  initialKind,
  onDone,
  onCards,
}: {
  subjects: ExerciseSubject[];
  pool: Exercise[];
  initialSubject?: ExerciseSubject;
  initialTopic?: string;
  initialKind: Kind;
  onDone: (list: Exercise[], title: string) => void;
  onCards: (cards: Flashcard[], title: string) => void;
}) {
  const { ai, data, addGenerated, addGeneratedCards, toast } = useStore();
  const [kind, setKind] = useState<Kind>(initialKind);
  const { openAi } = useAccount();
  const { files, exams, pdfs, ready } = useSpace();
  const [source, setSource] = useState<Source>("topic");
  const [subject, setSubject] = useState<ExerciseSubject>(
    initialSubject ?? subjects[0],
  );
  const [topic, setTopic] = useState(initialTopic ?? "");
  const [examId, setExamId] = useState("");
  const [fileIds, setFileIds] = useState<string[]>([]);
  const [count, setCount] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const topics = Array.from(
    new Set(pool.filter((e) => e.subject === subject).map((e) => e.topic)),
  );
  const examChoices = [
    ...exams.map((e) => ({
      id: `exam:${e.id}`,
      name: `${e.title} (${e.season} ${e.year})`,
    })),
    ...pdfs.map((p) => ({
      id: `pdf:${p.id}`,
      name: `${p.title} · ${p.meta} · ${p.label}`,
    })),
  ];

  const sources = async (): Promise<StudySource[]> => {
    if (source === "files") {
      return files
        .filter((f) => fileIds.includes(f.id))
        .map((f) => ({
          id: f.id,
          name: f.name,
          kind: "file" as const,
          text: f.text,
        }));
    }
    const [kind, id] = [
      examId.slice(0, examId.indexOf(":")),
      examId.slice(examId.indexOf(":") + 1),
    ];
    if (kind === "exam") {
      const e = exams.find((x) => x.id === id);
      return e
        ? [
            {
              id: e.id,
              name: e.title,
              kind: "exam",
              text: `${e.examText}\n\n${e.solutionText}`,
            },
          ]
        : [];
    }
    const p = pdfs.find((x) => x.id === id);
    if (!p) return [];
    const { text } = await extractText(
      new File(
        [p.blob],
        p.fileName.toLowerCase().endsWith(".pdf")
          ? p.fileName
          : `${p.fileName}.pdf`,
        { type: "application/pdf" },
      ),
    );
    return [{ id: p.id, name: `${p.title} · ${p.meta}`, kind: "exam", text }];
  };

  const create = async () => {
    setError(null);
    if (source === "topic" && topic.trim().length < 2)
      return setError("כתבו או בחרו נושא");
    if (source === "exam" && !examId) return setError("בחרו בחינה");
    if (source === "files" && fileIds.length === 0)
      return setError("סמנו לפחות קובץ אחד");
    if (source === "topic" && !ai)
      return setError("כדי ליצור מנושא צריך לחבר מודל שפה.");
    setBusy(true);
    try {
      const req: GenerateRequest = {
        subject,
        grade: GRADE_TO_EXERCISE[data.profile?.grade ?? "יא"],
        count,
      };
      if (kind === "cards") {
        let cards: Flashcard[] = [];
        if (source === "topic") {
          cards = await generateCardsFromTopic(ai!, {
            ...req,
            topic: topic.trim(),
          });
        } else {
          const src = await sources();
          if (
            src
              .map((s) => s.text)
              .join(" ")
              .trim()
              .split(/\s+/).length < 60
          )
            throw new Error("short");
          const made = await generateCardsFromSources(
            src,
            {
              ...req,
              sourceName: src
                .map((s) => s.name)
                .join(", ")
                .slice(0, 60),
            },
            ai,
          );
          if (ai && !made.usedModel)
            toast("המודל לא הצליח, אז יצרנו כרטיסיות ישירות מהטקסט", "info");
          cards = made.cards;
        }
        if (!cards.length) throw new Error("empty");
        addGeneratedCards(cards);
        toast(`נוצרו ${cards.length} כרטיסיות חדשות`);
        onCards(cards, `כרטיסיות חדשות · ${subject}`);
        setBusy(false);
        return;
      }
      let list: Exercise[] = [];
      if (source === "topic") {
        list = await generateWithModel(ai!, { ...req, topic: topic.trim() });
      } else {
        const src = await sources();
        const text = src.map((s) => `### ${s.name}\n${s.text}`).join("\n\n");
        if (text.trim().split(/\s+/).length < 60) throw new Error("short");
        const named = {
          ...req,
          sourceText: text,
          sourceName: src
            .map((s) => s.name)
            .join(", ")
            .slice(0, 60),
        };
        if (ai) {
          try {
            list = await generateWithModel(ai, named);
          } catch {
            toast("המודל לא הצליח, אז יצרנו שאלות ישירות מהטקסט", "info");
          }
        }
        if (!list.length) list = generateFromText(src, named);
      }
      if (!list.length) throw new Error("empty");
      addGenerated(list);
      toast(`נוצרו ${list.length} תרגילים חדשים`);
      onDone(list, `תרגילים חדשים · ${subject}`);
    } catch (e) {
      const code = e instanceof Error ? e.message : "";
      setError(
        code === "short"
          ? "החומר שנבחר קצר מדי. בחרו מקור עם כמה פסקאות לפחות."
          : code === "empty"
            ? "לא הצלחנו ליצור תוכן תקין מהמקור הזה. נסו מקור אחר."
            : /לא נמצא טקסט|סרוק/.test(code)
              ? "בקובץ הזה אין טקסט שאפשר לקרוא (כנראה PDF סרוק)."
              : "היצירה נכשלה. בדקו את החיבור למודל השפה ונסו שוב.",
      );
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="-mt-2 text-sm text-muted">
        מה שנוצר נשמר בחשבון, מצטרף למאגר שלכם ומסומן כתוכן שנוצר אוטומטית. כדאי
        לבדוק אותו מול החומר.
      </p>

      <div
        className="grid grid-cols-2 rounded-lg border border-line bg-paper p-1 text-sm font-semibold"
        role="tablist"
        aria-label="מה ליצור"
      >
        {(
          [
            ["quiz", "חידון"],
            ["cards", "כרטיסיות"],
          ] as [Kind, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={kind === id}
            onClick={() => (setKind(id), setError(null))}
            className={`rounded-md py-2 ${kind === id ? "bg-brand text-white" : "text-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 rounded-lg border border-line bg-paper p-1 text-sm font-semibold">
        {(
          [
            ["topic", "מנושא"],
            ["exam", "מבחינה שמורה"],
            ["files", "מהקבצים שלי"],
          ] as [Source, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => (setSource(id), setError(null))}
            className={`rounded-md py-2 ${source === id ? "bg-card text-ink shadow-sm" : "text-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="מקצוע">
          <select
            value={subject}
            onChange={(e) => (
              setSubject(e.target.value as ExerciseSubject),
              setTopic("")
            )}
            className={input}
          >
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        <Field label={kind === "cards" ? "כמה כרטיסיות" : "כמה שאלות"}>
          <select
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className={input}
          >
            {[5, 6, 8, 10].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {source === "topic" && (
        <Field label="נושא">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            list="practice-topics"
            className={input}
            placeholder="למשל: הפרדת רשויות, שירת ביאליק"
            maxLength={80}
          />
          <datalist id="practice-topics">
            {topics.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </Field>
      )}

      {source === "exam" &&
        (!ready ? (
          <p className="text-sm text-muted">טוען…</p>
        ) : examChoices.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-4 py-3 text-sm text-muted">
            אין עדיין בחינות שמורות. בארכיון הבגרויות אפשר לשמור בחינה, או לשמור
            במכשיר קובץ PDF של שאלון מיואל גבע, ואז היא תופיע כאן.
          </p>
        ) : (
          <Field label="בחינה מהארכיון">
            <select
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              className={input}
            >
              <option value="">בחרו בחינה</option>
              {examChoices.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        ))}

      {source === "files" &&
        (!ready ? (
          <p className="text-sm text-muted">טוען…</p>
        ) : files.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-4 py-3 text-sm text-muted">
            אין עדיין קבצים במרחב האישי. העלו סיכום או קובץ, והוא יופיע כאן.
          </p>
        ) : (
          <ul className="max-h-52 overflow-y-auto rounded-lg border border-line">
            {files.map((f) => (
              <li key={f.id} className="border-b border-line last:border-0">
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-paper">
                  <input
                    type="checkbox"
                    checked={fileIds.includes(f.id)}
                    onChange={() =>
                      setFileIds((cur) =>
                        cur.includes(f.id)
                          ? cur.filter((x) => x !== f.id)
                          : [...cur, f.id],
                      )
                    }
                    className="size-4 accent-[var(--color-brand)]"
                  />
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                </label>
              </li>
            ))}
          </ul>
        ))}

      {!ai && (
        <p className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-paper px-4 py-3 text-sm">
          <span className="min-w-48 flex-1">
            {source === "topic"
              ? "יצירה מנושא דורשת חיבור של מודל שפה (מפתח שלכם של OpenAI או Gemini)."
              : "בלי מודל שפה ייווצרו שאלות או כרטיסיות בסיסיות ישירות מהטקסט. עם מודל מחובר התוכן מגוון יותר."}
          </span>
          <button
            onClick={openAi}
            className="font-semibold text-brand hover:underline"
          >
            חיבור מודל שפה
          </button>
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-bad"
        >
          {error}
        </p>
      )}

      <button
        onClick={create}
        disabled={busy}
        className={`${btn.primary} py-3`}
      >
        {busy ? (
          <Loader2 className="size-5 animate-spin" />
        ) : (
          <Sparkles className="size-5" />
        )}{" "}
        {kind === "cards" ? "צור כרטיסיות" : "צור חידון"}
      </button>
    </div>
  );
}
