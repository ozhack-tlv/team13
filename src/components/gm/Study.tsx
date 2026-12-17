"use client";

import { AlertTriangle, Check, Lightbulb, RotateCcw, RotateCw } from "lucide-react";
import { useState } from "react";
import { FLASHCARDS, SUBJECTS, SUMMARIES, type Flashcard, type Subject } from "@/data/gmasterData";
import { useStore } from "@/lib/gm/store";
import { Card, SectionTitle, SubjectChip, SUBJECT_STYLE } from "./ui";

type Tab = "cards" | "summaries";
type CardFilter = "all" | "review" | "known" | "new";

export function Study() {
  const { data, setFlashcard, toast } = useStore();
  const [tab, setTab] = useState<Tab>("cards");
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [filter, setFilter] = useState<CardFilter>("all");

  const cards = FLASHCARDS.filter((c) => {
    if (subject !== "all" && c.subject !== subject) return false;
    const st = data.flashcards[c.id];
    if (filter === "known") return st === "known";
    if (filter === "review") return st === "review";
    if (filter === "new") return !st;
    return true;
  });
  const known = FLASHCARDS.filter((c) => data.flashcards[c.id] === "known").length;
  const summaries = SUMMARIES.filter((s) => subject === "all" || s.subject === subject);

  return (
    <div>
      <SectionTitle kicker="סיכומים ומושגון" title="חזרה ממוקדת לפני הבחינה" sub={`${known} מתוך ${FLASHCARDS.length} מושגים בשליטה`} />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="grid grid-cols-2 rounded-xl border border-line bg-white p-1 font-semibold">
          {(
            [
              ["cards", "מושגון"],
              ["summaries", "סיכומים"],
            ] as [Tab, string][]
          ).map(([id, l]) => (
            <button key={id} onClick={() => setTab(id)} className={`rounded-lg px-5 py-2 transition ${tab === id ? "bg-brand text-white" : "text-muted"}`}>
              {l}
            </button>
          ))}
        </div>
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value as Subject | "all")}
          className="rounded-xl border border-line bg-white px-3 py-2.5 font-semibold"
          aria-label="מקצוע"
        >
          <option value="all">כל המקצועות</option>
          {SUBJECTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {tab === "cards" && (
          <div className="flex flex-wrap gap-1.5 text-sm font-semibold">
            {(
              [
                ["all", "הכל"],
                ["new", "חדשים"],
                ["review", "לחזרה"],
                ["known", "שולט/ת"],
              ] as [CardFilter, string][]
            ).map(([id, l]) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                className={`rounded-full border px-3 py-1.5 transition ${filter === id ? "border-brand bg-brand-soft text-brand" : "border-line bg-white text-muted"}`}
              >
                {l}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === "cards" ? (
        <>
          <div className="mb-5 h-2 overflow-hidden rounded-full bg-line/70">
            <div className="h-full bg-ok transition-all duration-700" style={{ width: `${(known / FLASHCARDS.length) * 100}%` }} />
          </div>
          {cards.length === 0 ? (
            <Card className="p-10 text-center text-muted">אין כרטיסיות בקטגוריה הזו.</Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((c) => (
                <FlipCard
                  key={c.id}
                  card={c}
                  status={data.flashcards[c.id]}
                  onMark={(v) => {
                    const cur = data.flashcards[c.id];
                    setFlashcard(c.id, cur === v ? null : v);
                    if (cur !== v) toast(v === "known" ? `"${c.term}" סומן כשולט/ת` : `"${c.term}" נוסף לחזרה`, v === "known" ? "success" : "info");
                  }}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {summaries.map((s) => (
            <Card key={s.id} className="flex flex-col gap-4 p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold">{s.title}</h2>
                <SubjectChip subject={s.subject} />
              </div>
              <p className="text-muted">{s.intro}</p>
              {s.sections.map((sec) => (
                <div key={sec.heading}>
                  <h3 className="mb-2 font-bold">{sec.heading}</h3>
                  <ul className="flex flex-col gap-1.5">
                    {sec.points.map((p) => (
                      <li key={p} className="flex gap-2 leading-relaxed">
                        <span className={`mt-2 size-1.5 shrink-0 rounded-full ${SUBJECT_STYLE[s.subject].dot}`} />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="mt-auto rounded-xl border border-warn/30 bg-amber-50 p-4">
                <h3 className="mb-2 flex items-center gap-2 font-bold text-warn">
                  <AlertTriangle className="size-5" /> טעויות נפוצות בבגרות
                </h3>
                <ul className="flex flex-col gap-1 text-sm">
                  {s.mistakes.map((m) => (
                    <li key={m}>✗ {m}</li>
                  ))}
                </ul>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function FlipCard({ card, status, onMark }: { card: Flashcard; status?: "known" | "review"; onMark: (v: "known" | "review") => void }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="gm-flip h-64">
      <div className={`gm-flip-inner relative size-full ${flipped ? "flipped" : ""}`}>
        <button
          onClick={() => setFlipped(true)}
          className={`gm-face absolute inset-0 flex flex-col rounded-2xl border bg-white p-5 ${flipped ? "pointer-events-none" : ""} text-start shadow-sm transition hover:shadow-md ${
            status === "known" ? "border-ok/40" : status === "review" ? "border-warn/40" : "border-line"
          }`}
          aria-label={`כרטיסיה: ${card.term}. לחצו להפיכה`}
          tabIndex={flipped ? -1 : 0}
        >
          <div className="flex items-center justify-between">
            <SubjectChip subject={card.subject} />
            {status && (
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${status === "known" ? "bg-green-50 text-ok" : "bg-amber-50 text-warn"}`}>
                {status === "known" ? "שולט/ת" : "לחזרה"}
              </span>
            )}
          </div>
          <span className="my-auto text-center font-display text-2xl font-bold">{card.term}</span>
          <span className="flex items-center justify-center gap-1 text-xs text-muted">
            <RotateCw className="size-3.5" /> לחצו להפיכה
          </span>
        </button>
        <div className={`gm-face gm-back absolute inset-0 flex flex-col gap-2 rounded-2xl border border-brand/30 bg-brand-soft p-5 ${flipped ? "" : "pointer-events-none"}`}>
          <div className="flex items-center justify-between">
            <span className="font-bold">{card.term}</span>
            <button onClick={() => setFlipped(false)} className="rounded-md p-1 text-muted hover:bg-white" aria-label="חזרה לצד הקדמי" tabIndex={flipped ? 0 : -1}>
              <RotateCcw className="size-4" />
            </button>
          </div>
          <p className="text-sm leading-relaxed">{card.definition}</p>
          <p className="flex gap-1.5 rounded-lg bg-white/80 p-2 text-xs leading-relaxed">
            <Lightbulb className="size-4 shrink-0 text-warn" />
            <span>
              <b>טיפ לבגרות:</b> {card.tip}
            </span>
          </p>
          <div className="mt-auto grid grid-cols-2 gap-2">
            <button
              onClick={() => onMark("review")}
              tabIndex={flipped ? 0 : -1}
              className={`rounded-lg py-2 text-sm font-semibold transition ${status === "review" ? "bg-warn text-white" : "bg-white text-warn hover:bg-amber-50"}`}
            >
              לחזרה
            </button>
            <button
              onClick={() => onMark("known")}
              tabIndex={flipped ? 0 : -1}
              className={`flex items-center justify-center gap-1 rounded-lg py-2 text-sm font-semibold transition ${status === "known" ? "bg-ok text-white" : "bg-white text-ok hover:bg-green-50"}`}
            >
              <Check className="size-4" /> שולט/ת
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
