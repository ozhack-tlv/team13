"use client";

import { AlarmClock, ChevronDown, Clock, Flag, Play, RotateCcw, Save, Timer } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SUBJECTS, type Subject } from "@/data/gmasterData";
import { gradeLocal, type GradeResult } from "@/lib/gm/grader";
import { useStore, type SimState } from "@/lib/gm/store";
import { btn, Card, scoreColor, ScoreRing, SectionTitle, SubjectChip, SUBJECT_STYLE, Tag } from "./ui";
import { ResultPanel } from "./Workspace";

const DURATION_MS = 45 * 60 * 1000;

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export function Simulation() {
  const { data } = useStore();
  const sim = data.sim;
  if (!sim) return <Setup />;
  if (sim.finished) return <Report sim={sim} />;
  return <Exam sim={sim} />;
}

function Setup() {
  const { questions, setSim, toast } = useStore();
  const [subject, setSubject] = useState<Subject | "mixed">("mixed");

  const start = () => {
    const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
    let pool = subject === "mixed" ? shuffle(questions) : shuffle(questions.filter((q) => q.subject === subject));
    if (subject === "mixed") {
      // one per subject where possible
      const seen = new Set<string>();
      pool = [...pool.filter((q) => (seen.has(q.subject) ? false : (seen.add(q.subject), true))), ...pool];
    }
    const ids = Array.from(new Set([...pool, ...shuffle(questions)].map((q) => q.id))).slice(0, 3);
    const now = Date.now();
    setSim({ questionIds: ids, startedAt: now, endsAt: now + DURATION_MS, answers: {}, current: 0 });
    toast("המתכונת התחילה – בהצלחה! ⏱️", "info");
  };

  return (
    <div>
      <SectionTitle kicker="מתכונת בתנאי בגרות" title="45 דקות. 3 שאלות. בלי רמזים." sub="כמו בבחינה האמיתית: כתיבה חופשית, שעון רץ, ודוח ציונים לפי המחוון בסוף." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-3 font-bold">בחרו מקצוע</h2>
          <div className="mb-6 flex flex-wrap gap-2">
            <button
              onClick={() => setSubject("mixed")}
              className={`rounded-full border px-4 py-2 font-semibold transition ${subject === "mixed" ? "border-brand bg-brand text-white" : "border-line bg-white"}`}
            >
              מעורב
            </button>
            {SUBJECTS.map((s) => (
              <button
                key={s}
                onClick={() => setSubject(s)}
                className={`flex items-center gap-1.5 rounded-full border px-4 py-2 font-semibold transition ${subject === s ? "border-brand bg-brand text-white" : "border-line bg-white"}`}
              >
                <span className={`size-2 rounded-full ${subject === s ? "bg-white" : SUBJECT_STYLE[s].dot}`} />
                {s}
              </button>
            ))}
          </div>
          <button onClick={start} className={`${btn.primary} w-full py-3 text-lg`}>
            <Play className="size-5" /> התחל מתכונת
          </button>
        </Card>
        <Card className="p-6">
          <h2 className="mb-3 font-bold">הנחיות</h2>
          <ul className="flex flex-col gap-3 text-sm">
            <li className="flex gap-2">
              <Timer className="size-5 shrink-0 text-brand" /> משך הבחינה 45 דקות. בתום הזמן הבחינה תוגש אוטומטית.
            </li>
            <li className="flex gap-2">
              <Save className="size-5 shrink-0 text-brand" /> התשובות נשמרות אוטומטית – אפשר לעבור בין שאלות ואפילו לרענן את הדף.
            </li>
            <li className="flex gap-2">
              <Flag className="size-5 shrink-0 text-brand" /> בסיום תקבלו ציון לכל שאלה, משוב לפי מחוון ותשובה לדוגמה.
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Exam({ sim }: { sim: SimState }) {
  const { questions, setSim, recordResult, toast } = useStore();
  const [now, setNow] = useState(() => Date.now());
  const [confirmEnd, setConfirmEnd] = useState(false);
  const submitted = useRef(false);
  const qs = sim.questionIds.map((id) => questions.find((q) => q.id === id)).filter((q) => q != null);
  const q = qs[sim.current] ?? qs[0];
  const left = sim.endsAt - now;

  const submit = useCallback(
    (auto: boolean) => {
      if (submitted.current) return;
      submitted.current = true;
      const results: Record<string, GradeResult> = {};
      for (const qq of qs) {
        const r = gradeLocal(qq, { mode: "free", parts: ["", "", ""], free: sim.answers[qq.id] ?? "" });
        results[qq.id] = r;
        if ((sim.answers[qq.id] ?? "").trim()) recordResult(qq.id, r);
      }
      const totalPts = qs.reduce((s, x) => s + x.points, 0);
      const score = Math.round(qs.reduce((s, x) => s + (results[x.id].score * x.points) / 100, 0) / Math.max(1, totalPts) * 100);
      setSim((prev) => (prev ? { ...prev, finished: { results, score, usedMs: Math.min(DURATION_MS, Date.now() - prev.startedAt) } } : prev));
      toast(auto ? "הזמן נגמר – הבחינה הוגשה אוטומטית" : "הבחינה הוגשה!", auto ? "info" : "success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [qs, sim.answers, recordResult, setSim, toast],
  );

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (left <= 0) submit(true);
  }, [left, submit]);

  if (!q) {
    return (
      <Card className="p-8 text-center">
        <p className="mb-4">השאלות של המתכונת הזו כבר לא קיימות במאגר.</p>
        <button onClick={() => setSim(null)} className={btn.primary}>
          מתכונת חדשה
        </button>
      </Card>
    );
  }

  const urgent = left < 5 * 60 * 1000;
  const answered = qs.filter((x) => (sim.answers[x.id] ?? "").trim().length > 0).length;

  return (
    <div>
      <div className={`sticky top-[112px] z-30 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3 shadow-sm xl:top-[72px] ${urgent ? "border-bad/40 bg-red-50" : "border-line bg-white"}`}>
        <div className="flex items-center gap-2">
          {urgent ? <AlarmClock className="size-6 animate-pulse text-bad" /> : <Clock className="size-6 text-brand" />}
          <span dir="ltr" className={`font-display text-2xl font-bold tabular-nums ${urgent ? "text-bad" : ""}`}>
            {fmt(left)}
          </span>
          <span className="hidden text-sm text-muted sm:inline">· נענו {answered}/{qs.length}</span>
        </div>
        <div className="flex gap-1">
          {qs.map((x, i) => (
            <button
              key={x.id}
              onClick={() => setSim((p) => (p ? { ...p, current: i } : p))}
              className={`relative rounded-lg px-3 py-2 text-sm font-semibold transition ${i === sim.current ? "bg-brand text-white" : "bg-paper text-ink hover:bg-brand-soft"}`}
            >
              שאלה {i + 1}
              {(sim.answers[x.id] ?? "").trim() && <span className="absolute -top-1 -end-1 size-2.5 rounded-full border-2 border-white bg-ok" />}
            </button>
          ))}
        </div>
        {!confirmEnd ? (
          <button onClick={() => setConfirmEnd(true)} className={`${btn.secondary} py-2`}>
            <Flag className="size-4" /> סיום והגשה
          </button>
        ) : (
          <span className="flex items-center gap-1">
            <button onClick={() => submit(false)} className="rounded-xl bg-bad px-3 py-2 text-sm font-semibold text-white">
              להגיש עכשיו?
            </button>
            <button onClick={() => setConfirmEnd(false)} className={btn.ghost}>
              ביטול
            </button>
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 lg:sticky lg:top-44 lg:max-h-[calc(100vh-12rem)] lg:self-start lg:overflow-y-auto">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <SubjectChip subject={q.subject} />
            <Tag>{q.points} נק׳</Tag>
            <Tag>{q.type}</Tag>
          </div>
          <h2 className="mb-2 font-bold">{q.topic}</h2>
          <p className="mb-4 text-[17px] font-semibold leading-relaxed">{q.prompt}</p>
          {q.source && (
            <div className={`whitespace-pre-line rounded-xl p-4 leading-loose ${SUBJECT_STYLE[q.subject].soft}`}>
              <p className="mb-1 text-xs font-bold text-muted">{q.sourceTitle ?? "קטע מקור"}</p>
              {q.source}
            </div>
          )}
        </Card>
        <Card className="flex flex-col gap-3 p-5">
          <label htmlFor="sim-answer" className="font-bold">
            תשובה לשאלה {sim.current + 1}
          </label>
          <textarea
            id="sim-answer"
            key={q.id}
            value={sim.answers[q.id] ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              setSim((p) => (p ? { ...p, answers: { ...p.answers, [q.id]: v } } : p));
            }}
            rows={16}
            placeholder="כתבו כאן את תשובתכם המלאה – ציין, הצג והסבר…"
            className="w-full resize-y rounded-xl border border-line bg-white p-3 leading-relaxed outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
          />
          <div className="flex items-center justify-between text-xs text-muted">
            <span>{(sim.answers[q.id] ?? "").trim().split(/\s+/).filter(Boolean).length} מילים</span>
            <span className="flex items-center gap-1">
              <Save className="size-3.5" /> נשמר אוטומטית
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <button
              disabled={sim.current === 0}
              onClick={() => setSim((p) => (p ? { ...p, current: p.current - 1 } : p))}
              className={btn.secondary}
            >
              לשאלה הקודמת
            </button>
            {sim.current < qs.length - 1 ? (
              <button onClick={() => setSim((p) => (p ? { ...p, current: p.current + 1 } : p))} className={btn.primary}>
                לשאלה הבאה
              </button>
            ) : (
              <button onClick={() => setConfirmEnd(true)} className={btn.primary}>
                <Flag className="size-4" /> סיום והגשה
              </button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Report({ sim }: { sim: SimState }) {
  const { questions, setSim, data, toast } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const fin = sim.finished!;
  const qs = sim.questionIds.map((id) => questions.find((q) => q.id === id)).filter((q) => q != null);

  return (
    <div>
      <SectionTitle kicker="דוח מתכונת" title="תוצאות המתכונת" sub={`זמן כתיבה: ${fmt(fin.usedMs)} מתוך 45:00`} />
      <Card className="mb-6 flex flex-wrap items-center gap-6 p-6">
        <ScoreRing score={fin.score} size={128} label="ציון משוקלל" />
        <div className="grid flex-1 gap-2 sm:grid-cols-3">
          {qs.map((q, i) => {
            const r = fin.results[q.id];
            return (
              <div key={q.id} className="rounded-xl bg-paper p-3">
                <p className="text-xs text-muted">
                  שאלה {i + 1} · {q.points} נק׳
                </p>
                <p className="truncate font-semibold">{q.topic}</p>
                <p className={`font-display text-2xl font-bold ${scoreColor(r?.score ?? 0)}`}>{r?.score ?? 0}</p>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="flex flex-col gap-3">
        {qs.map((q, i) => {
          const r = fin.results[q.id];
          if (!r) return null;
          const isOpen = open === q.id;
          return (
            <Card key={q.id}>
              <button onClick={() => setOpen(isOpen ? null : q.id)} className="flex w-full items-center gap-3 p-4 text-start" aria-expanded={isOpen}>
                <span className="font-bold">שאלה {i + 1}</span>
                <SubjectChip subject={q.subject} />
                <span className="flex-1 truncate text-muted">{q.topic}</span>
                <span className={`font-display font-bold ${scoreColor(r.score)}`}>{r.score}</span>
                <ChevronDown className={`size-5 transition ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="border-t border-line p-4">
                  <div className="mb-4 whitespace-pre-line rounded-xl bg-paper p-3 text-sm">
                    <p className="mb-1 text-xs font-bold text-muted">התשובה שלכם</p>
                    {sim.answers[q.id]?.trim() || "(לא נכתבה תשובה)"}
                  </div>
                  <ResultPanel q={q} result={r} prevSkills={null} skills={data.skills} />
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <button
        onClick={() => {
          setSim(null);
          toast("אפשר להתחיל מתכונת חדשה", "info");
        }}
        className={`${btn.primary} mt-6`}
      >
        <RotateCcw className="size-4" /> מתכונת חדשה
      </button>
    </div>
  );
}
