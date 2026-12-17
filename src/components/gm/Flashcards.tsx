"use client";

import { Layers, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { EXERCISE_SUBJECTS, SUBJECTS_WITH_UNITS, type ExerciseSubject, type Flashcard } from "@/data/exercises";
import { deckStats, pickCards } from "@/lib/gm/practice";
import { EMPTY_PRACTICE, useStore } from "@/lib/gm/store";
import type { Deck } from "./FlashcardSession";
import { btn, Card, input } from "./ui";

const DECK_SIZES = [10, 20, 40];

/** The flashcards side of the practice lobby: choose a deck, see how much of each subject is known */
export function FlashcardLobby({ pool, onStart }: { pool: Flashcard[]; onStart: (deck: Deck) => void }) {
  const { data } = useStore();
  const progress = useMemo(() => (data.practice ?? EMPTY_PRACTICE).cards ?? {}, [data.practice]);
  const stats = useMemo(() => deckStats(pool, progress), [pool, progress]);
  const subjects = EXERCISE_SUBJECTS.filter((s) => stats.some((x) => x.subject === s));

  const [subject, setSubject] = useState<ExerciseSubject | "all">("all");
  const [topic, setTopic] = useState("all");
  const [size, setSize] = useState(DECK_SIZES[0]);
  const [units, setUnits] = useState<"all" | "3" | "4" | "5">("all");

  const hasUnits = subject !== "all" && SUBJECTS_WITH_UNITS.includes(subject);
  const inSubject = pool.filter((c) => (subject === "all" || c.subject === subject) && (!hasUnits || units === "all" || c.units === Number(units)));
  const topics = Array.from(new Set(inSubject.map((c) => c.topic)));
  const matching = inSubject.filter((c) => topic === "all" || c.topic === topic);
  const weak = pool.filter((c) => progress[c.id]?.level === 0);
  const mine = pool.filter((c) => c.generated);

  const chooseSubject = (s: ExerciseSubject | "all") => {
    setSubject(s);
    setTopic("all");
    setUnits("all");
  };

  const begin = () => {
    const name = [subject === "all" ? "כל המקצועות" : subject, topic === "all" ? null : topic].filter(Boolean).join(" · ");
    onStart({ title: `כרטיסיות · ${name}`, cards: pickCards(matching, progress, size) });
  };

  const count = Math.min(size, matching.length);

  return (
    <div>
      <Card className="flex flex-wrap items-end gap-3 p-5">
        <Field label="מקצוע">
          <select value={subject} onChange={(e) => chooseSubject(e.target.value as ExerciseSubject | "all")} className={input}>
            <option value="all">כל המקצועות</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        {hasUnits && (
          <Field label="יחידות לימוד">
            <select value={units} onChange={(e) => (setUnits(e.target.value as typeof units), setTopic("all"))} className={input}>
              <option value="all">כל הרמות</option>
              <option value="3">3 יח״ל</option>
              <option value="4">4 יח״ל</option>
              <option value="5">5 יח״ל</option>
            </select>
          </Field>
        )}
        <Field label="נושא">
          <select value={topic} onChange={(e) => setTopic(e.target.value)} className={input}>
            <option value="all">כל הנושאים</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="גודל החפיסה">
          <select value={size} onChange={(e) => setSize(Number(e.target.value))} className={input}>
            {DECK_SIZES.map((n) => (
              <option key={n} value={n}>
                {n} כרטיסיות
              </option>
            ))}
          </select>
        </Field>
        <button onClick={begin} disabled={count === 0} className={`${btn.primary} px-6`}>
          התחלה{count > 0 && <span className="font-mono text-sm opacity-80">· {count}</span>}
        </button>
        <p className="w-full text-sm text-muted">
          {count === 0 ? "אין כרטיסיות שמתאימות לבחירה הזו." : "כרטיסיות שעוד לא ראיתם או שלא זכרתם מופיעות ראשונות. מקש רווח הופך כרטיסייה, והמקשים 1, 2, 3 מדרגים אותה."}
        </p>
      </Card>

      <h2 className="mt-10 mb-3 text-lg font-semibold">החפיסות שלי</h2>
      {stats.length === 0 ? (
        <Card className="p-6 text-sm text-muted">אין כרטיסיות במקצועות שבפרופיל. אפשר להוסיף מקצועות דרך החשבון (השם למעלה), או ללחוץ ״הצג הכל״.</Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => {
            const st = stats.find((x) => x.subject === s)!;
            return (
              <button
                key={s}
                onClick={() => onStart({ title: `כרטיסיות · ${s}`, cards: pickCards(pool.filter((c) => c.subject === s), progress, size) })}
                className="rounded-xl border border-line bg-card p-5 text-start transition hover:border-brand"
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="flex items-center gap-2 text-lg font-semibold">
                    <Layers className="size-4 text-muted" /> {s}
                  </span>
                  <span className="font-mono text-sm text-muted">{Math.round((st.known / st.total) * 100)}%</span>
                </span>
                <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-line">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${(st.known / st.total) * 100}%` }} />
                </span>
                <span className="mt-2 block text-sm text-muted">
                  שולטים ב-{st.known} מתוך {st.total} כרטיסיות
                </span>
                {st.weak > 0 && <span className="mt-3 inline-block rounded-md border border-warn/30 bg-amber-50 px-2 py-0.5 text-xs text-warn">{st.weak} לחיזוק</span>}
              </button>
            );
          })}
        </div>
      )}

      {(weak.length > 0 || mine.length > 0) && (
        <div className="mt-6 flex flex-wrap gap-2">
          {weak.length > 0 && (
            <button onClick={() => onStart({ title: "כרטיסיות שלא זכרתי", cards: pickCards(weak, progress, 40) })} className={btn.secondary}>
              <RotateCcw className="size-4" /> כרטיסיות שלא זכרתי <span className="font-mono text-sm text-muted">{weak.length}</span>
            </button>
          )}
          {mine.length > 0 && (
            <button onClick={() => onStart({ title: "כרטיסיות מהחומר שלי", cards: pickCards(mine, progress, 40) })} className={btn.secondary}>
              <Layers className="size-4" /> כרטיסיות מהחומר שלי <span className="font-mono text-sm text-muted">{mine.length}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-40 flex-1 flex-col gap-1">
      <span className="text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}
