"use client";

import { RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Flashcard } from "@/data/exercises";
import { requeue } from "@/lib/gm/practice";
import { useStore, type CardLevel } from "@/lib/gm/store";
import { RichText } from "./RichText";
import { btn, Card, Tag } from "./ui";

export interface Deck {
  title: string;
  cards: Flashcard[];
}

const RATINGS: { level: CardLevel; label: string; key: string; style: string }[] = [
  { level: 0, label: "לא זכרתי", key: "1", style: "border-bad/30 text-bad hover:bg-red-50" },
  { level: 1, label: "כמעט", key: "2", style: "border-warn/30 text-warn hover:bg-amber-50" },
  { level: 2, label: "שולט", key: "3", style: "border-ok/30 text-ok hover:bg-green-50" },
];

/** how many times one card may come back in a session after "did not remember" / "almost" */
const MAX_RETURNS: Record<CardLevel, number> = { 0: 3, 1: 1, 2: 0 };

/** A full-screen flashcard session: flip, rate, and cards that were not remembered come back sooner */
export function FlashcardSession({ deck, onExit, onRestart }: { deck: Deck; onExit: () => void; onRestart: (deck: Deck) => void }) {
  const { rateCard } = useStore();
  const [queue, setQueue] = useState<Flashcard[]>(deck.cards);
  const [flipped, setFlipped] = useState(false);
  /** the first rating of every card in this session (for the summary) */
  const [first, setFirst] = useState<Record<string, CardLevel>>({});
  const [returns, setReturns] = useState<Record<string, number>>({});

  const card = queue[0];
  const total = deck.cards.length;
  const finished = total - new Set(queue.map((c) => c.id)).size;

  const rate = useCallback(
    (level: CardLevel) => {
      if (!card || !flipped) return;
      rateCard(card.id, level);
      setFirst((cur) => (card.id in cur ? cur : { ...cur, [card.id]: level }));
      const back = (returns[card.id] ?? 0) < MAX_RETURNS[level];
      if (back) setReturns((cur) => ({ ...cur, [card.id]: (cur[card.id] ?? 0) + 1 }));
      setQueue((q) => requeue(q, back ? level : 2));
      setFlipped(false);
    },
    [card, flipped, rateCard, returns],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onExit();
      if (!card) return;
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ["1", "2", "3"].includes(e.key)) {
        e.preventDefault();
        rate((Number(e.key) - 1) as CardLevel);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, flipped, rate, onExit]);

  // the page behind must not scroll while the session covers it
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-paper" role="dialog" aria-modal="true" aria-label={deck.title}>
      <div className="sticky top-0 z-10 border-b border-line bg-card">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center gap-4 px-4">
          <button onClick={onExit} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-muted hover:bg-paper hover:text-ink">
            <X className="size-4" /> יציאה
          </button>
          <span className="truncate font-semibold">{deck.title}</span>
          <span className="flex-1" />
          {card && (
            <span className="shrink-0 text-sm text-muted">
              <span className="font-mono text-ink">{finished}</span> מתוך <span className="font-mono text-ink">{total}</span> כרטיסיות
            </span>
          )}
        </div>
        <div className="h-1 bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={finished}>
          <div className="h-full bg-brand transition-[width] duration-300" style={{ width: `${total ? (finished / total) * 100 : 0}%` }} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        {card ? (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted">
              <span className="font-semibold text-ink">{card.subject}</span>
              <span>·</span>
              <span>
                {card.topic} · {card.subtopic}
              </span>
              <span className="flex-1" />
              {(returns[card.id] ?? 0) > 0 && <Tag>חוזרת שוב</Tag>}
              {card.generated && <Tag>נוצרה מהחומר שלי</Tag>}
            </div>

            <button
              key={`${card.id}-${returns[card.id] ?? 0}`}
              onClick={() => setFlipped((f) => !f)}
              className="gm-flip block h-80 w-full text-start sm:h-96"
              aria-label={flipped ? "הצד האחורי של הכרטיסייה. לחיצה חוזרת לצד הקדמי" : "הצד הקדמי של הכרטיסייה. לחיצה מציגה את התשובה"}
            >
              <span className={`gm-flip-inner relative block size-full ${flipped ? "flipped" : ""}`}>
                <span className="gm-face absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl border border-line bg-card p-8 text-center">
                  <span className="text-xs font-semibold tracking-wide text-muted">מושג</span>
                  <RichText inline text={card.front} className="text-2xl leading-snug font-bold sm:text-3xl" />
                </span>
                <span className="gm-face gm-back absolute inset-0 flex flex-col gap-4 overflow-y-auto rounded-2xl border border-brand bg-card p-8">
                  <RichText inline text={card.front} className="text-xs font-semibold tracking-wide text-brand" />
                  <RichText inline text={card.back} className="text-lg leading-relaxed" />
                  {card.example && (
                    <span className="mt-auto block rounded-lg bg-paper px-4 py-3 text-sm leading-relaxed">
                      <span className="mb-1 block text-xs font-semibold text-muted">דוגמה</span>
                      <RichText inline text={card.example} className="block" />
                    </span>
                  )}
                </span>
              </span>
            </button>

            {flipped ? (
              <div className="mt-5 grid grid-cols-3 gap-2" role="group" aria-label="כמה טוב זכרתם את הכרטיסייה">
                {RATINGS.map((r) => (
                  <button key={r.level} onClick={() => rate(r.level)} className={`flex flex-col items-center gap-1 rounded-xl border bg-card py-3 font-semibold transition ${r.style}`}>
                    {r.label}
                    <kbd className="hidden rounded border border-line bg-paper px-1.5 font-mono text-xs text-muted sm:inline">{r.key}</kbd>
                  </button>
                ))}
              </div>
            ) : (
              <button onClick={() => setFlipped(true)} className={`${btn.primary} mt-5 w-full py-3`}>
                הצג תשובה
                <kbd className="hidden rounded border border-white/40 px-1.5 font-mono text-xs sm:inline">רווח</kbd>
              </button>
            )}
            <p className="mt-4 hidden text-center text-sm text-muted sm:block">מקש רווח הופך את הכרטיסייה. אחרי ההיפוך: 1 לא זכרתי, 2 כמעט, 3 שולט. כרטיסייה שלא זכרתם תחזור בעוד כמה כרטיסיות.</p>
          </>
        ) : (
          <DeckSummary deck={deck} first={first} onExit={onExit} onRestart={onRestart} />
        )}
      </div>
    </div>,
    document.body,
  );
}

function DeckSummary({ deck, first, onExit, onRestart }: { deck: Deck; first: Record<string, CardLevel>; onExit: () => void; onRestart: (deck: Deck) => void }) {
  const count = (level: CardLevel) => deck.cards.filter((c) => first[c.id] === level).length;
  const weak = deck.cards.filter((c) => first[c.id] !== undefined && first[c.id] !== 2);
  return (
    <Card className="p-6 sm:p-8">
      <p className="text-sm font-semibold text-brand">{deck.title} · סיכום</p>
      <h2 className="mt-1 text-2xl font-bold">{weak.length === 0 ? "שליטה מלאה בחפיסה" : "עברתם על כל החפיסה"}</h2>
      <p className="mt-1 text-sm text-muted">הספירה לפי הפעם הראשונה שראיתם כל כרטיסייה במפגש הזה.</p>
      <div className="mt-5 grid grid-cols-3 gap-3 text-center">
        {RATINGS.map((r) => (
          <div key={r.level} className="rounded-xl border border-line p-4">
            <div className="font-mono text-2xl font-bold">{count(r.level)}</div>
            <div className="mt-1 text-sm text-muted">{r.label}</div>
          </div>
        ))}
      </div>
      {weak.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="כרטיסיות לחיזוק">
          {weak.map((c) => (
            <li key={c.id} className="rounded-md border border-warn/30 bg-amber-50 px-2 py-0.5 text-xs text-warn">
              <RichText inline text={c.front} />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        {weak.length > 0 && (
          <button onClick={() => onRestart({ title: "חזרה על כרטיסיות לחיזוק", cards: weak })} className={btn.primary}>
            <RotateCcw className="size-4" /> חזרה על מה שלא זכרתי <span className="font-mono text-sm opacity-80">· {weak.length}</span>
          </button>
        )}
        <button onClick={onExit} className={btn.secondary}>
          חזרה לתרגול
        </button>
      </div>
    </Card>
  );
}
