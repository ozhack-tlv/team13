"use client";

import { ArrowLeft, Crosshair } from "lucide-react";
import { useMemo } from "react";
import { skillName } from "@/lib/gm/grader";
import { daysBetween, fmtDate, fromISO, HE_DAYS, upcomingExams, useExamCalendar, useTimetable } from "@/lib/gm/school";
import { pickFocusQuestion, useStore } from "@/lib/gm/store";
import { todayColumn } from "./Schedule";
import { btn, Card } from "./ui";

// kept outside the component for the React purity lint
const today = () => new Date();
const todayLabel = () => {
  const d = today();
  return `יום ${HE_DAYS[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
};
const daysLeft = (iso: string) => daysBetween(today(), fromISO(iso));

/** First screen after login: today's lessons, the next exams and a way back into practice */
export function Dashboard() {
  const { data, go, questions, openQuestion, toast, filterSubjects } = useStore();
  const p = data.profile;
  const tt = useTimetable(p?.grade, p?.classNum);
  const cal = useExamCalendar(p?.grade, p?.classNum);

  const subjects = filterSubjects as Parameters<typeof upcomingExams>[1];
  const exams = useMemo(() => (cal.data ? upcomingExams(cal.data.events, subjects).slice(0, 4) : []), [cal.data, subjects]);

  const col = tt.data ? todayColumn(tt.data) : -1;
  const lessons =
    tt.data && col >= 0
      ? tt.data.hours.map((h, hi) => ({ h, cell: tt.data!.grid[hi]?.[col] })).filter((x) => x.cell && (x.cell.lessons.length || x.cell.changes.length))
      : [];

  const checked = Object.values(data.attempts).filter((a) => a.result);
  const solved = Object.values(data.practice?.results ?? {}).filter((r) => r.ok).length;
  const avg = checked.length ? Math.round(checked.reduce((s, a) => s + (a.bestScore ?? 0), 0) / checked.length) : null;

  const focus = () => {
    const { q, skill } = pickFocusQuestion(questions, data);
    toast(`אימון ממוקד: ${skillName(skill)}`, "info");
    openQuestion(q.id);
  };

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm text-muted">{todayLabel()}</p>
        <h1 className="mt-1 text-3xl font-bold">שלום, {p?.name.split(" ")[0]}</h1>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <PanelHead title="היום במערכת" link="למערכת המלאה" onLink={() => go("schedule")} />
          {tt.status === "loading" && !tt.data ? (
            <Rows />
          ) : lessons.length === 0 ? (
            <p className="text-sm text-muted">{tt.status === "error" ? "לא הצלחנו לטעון את המערכת מאתר שחף." : "אין שיעורים היום לפי המערכת."}</p>
          ) : (
            <ul className="divide-y divide-line">
              {lessons.map(({ h, cell }) => (
                <li key={h.num} className="flex items-baseline gap-4 py-2.5">
                  <span className="w-12 shrink-0 font-mono text-sm text-muted">{h.start}</span>
                  <div className="min-w-0 flex-1">
                    {cell!.lessons.slice(0, 2).map((l, i) => (
                      <p key={i} className="flex items-baseline justify-between gap-3">
                        <span className="truncate font-semibold">{l.subject}</span>
                        {l.room && <span className="shrink-0 font-mono text-xs text-muted">{l.room}</span>}
                      </p>
                    ))}
                    {cell!.lessons.length > 2 && <p className="text-xs text-muted">ועוד {cell!.lessons.length - 2} קבוצות</p>}
                    {cell!.changes.map((c, i) => (
                      <p key={i} className="text-sm text-warn">
                        {c.text}
                      </p>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <PanelHead title="מבחנים קרובים" link="ללוח המבחנים" onLink={() => go("schedule")} />
          {cal.status === "loading" && !cal.data ? (
            <Rows />
          ) : exams.length === 0 ? (
            <p className="text-sm text-muted">{cal.status === "error" ? "לא הצלחנו לטעון את לוח המבחנים." : "אין מבחנים קרובים במקצועות שלכם."}</p>
          ) : (
            <ul className="divide-y divide-line">
              {exams.map((e, i) => {
                const left = daysLeft(e.date);
                return (
                  <li key={`${e.date}-${i}`} className="flex items-baseline gap-4 py-2.5">
                    <span className="w-24 shrink-0 text-sm text-muted">{fmtDate(e.date)}</span>
                    <span className="min-w-0 flex-1 font-semibold">{e.text}</span>
                    <span className="shrink-0 font-mono text-xs text-muted">{left <= 0 ? "היום" : left === 1 ? "מחר" : `${left} ימים`}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="flex flex-wrap items-center gap-x-10 gap-y-5 p-6">
        <div className="min-w-56 flex-1">
          <h2 className="text-lg font-semibold">תרגול לבגרות</h2>
          <p className="mt-1 text-sm text-muted">תרגילים עם רמזים ופתרון מלא בכל המקצועות שלכם, ושאלות כתיבה עם בדיקה לפי מחוון.</p>
        </div>
        <dl className="flex gap-8">
          <div>
            <dt className="text-xs text-muted">תרגילים שנפתרו</dt>
            <dd className="font-mono text-2xl font-semibold">{solved}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">ציון כתיבה ממוצע</dt>
            <dd className="font-mono text-2xl font-semibold">{avg ?? "–"}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => go("practice")} className={btn.primary}>
            לתרגול
          </button>
          <button onClick={focus} className={btn.secondary}>
            <Crosshair className="size-4" /> שאלת כתיבה בנקודה החלשה
          </button>
        </div>
      </Card>
    </div>
  );
}

function PanelHead({ title, link, onLink }: { title: string; link: string; onLink: () => void }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <button onClick={onLink} className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
        {link} <ArrowLeft className="size-4" />
      </button>
    </div>
  );
}

function Rows() {
  return (
    <div className="flex flex-col gap-2" aria-label="טוען">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-8 animate-pulse rounded-md bg-line/60" />
      ))}
    </div>
  );
}
