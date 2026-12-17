"use client";

import { ArrowLeft, CheckCircle2, Circle, ClipboardList, LogOut, PartyPopper } from "lucide-react";
import { useStore } from "@/lib/gm/store";
import { btn, Card, ProgressBar, scoreColor, SubjectChip, Tag } from "./ui";

export function AssignmentView() {
  const { assignment, questions, data, openQuestion, closeAssignment, go } = useStore();
  if (!assignment) {
    return (
      <Card className="p-8 text-center">
        <p className="mb-4">אין משימה פעילה.</p>
        <button onClick={() => go("home")} className={btn.primary}>
          לדף הראשי
        </button>
      </Card>
    );
  }
  const qs = assignment.ids.map((id) => questions.find((q) => q.id === id)).filter((q) => q != null);
  const missing = assignment.ids.length - qs.length;
  const done = qs.filter((q) => data.attempts[q.id]?.result);
  const next = qs.find((q) => !data.attempts[q.id]?.result);
  const avg = done.length ? Math.round(done.reduce((s, q) => s + (data.attempts[q.id]?.bestScore ?? 0), 0) / done.length) : null;

  return (
    <div className="mx-auto max-w-3xl">
      <Card className="mb-6 overflow-hidden">
        <div className="bg-gradient-to-l from-brand to-[#3354e0] p-6 text-white">
          <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">
            <ClipboardList className="size-4" /> משימה מהמורה
          </p>
          <h1 className="text-2xl font-bold sm:text-3xl">{assignment.title || "משימת תרגול לבגרות"}</h1>
          <p className="mt-1 text-white/80">
            {qs.length} שאלות · {qs.reduce((s, q) => s + q.points, 0)} נק׳
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 p-5">
          <div className="flex-1">
            <div className="mb-1.5 flex justify-between text-sm font-semibold">
              <span>התקדמות</span>
              <span>
                {done.length}/{qs.length}
              </span>
            </div>
            <ProgressBar value={qs.length ? (done.length / qs.length) * 100 : 0} />
          </div>
          {next ? (
            <button onClick={() => openQuestion(next.id)} className={btn.primary}>
              {done.length ? "להמשיך" : "להתחיל"} <ArrowLeft className="size-4" />
            </button>
          ) : (
            qs.length > 0 && (
              <span className={`inline-flex items-center gap-2 font-bold ${scoreColor(avg ?? 0)}`}>
                <PartyPopper className="size-5" /> כל הכבוד! ממוצע {avg}
              </span>
            )
          )}
        </div>
      </Card>

      {missing > 0 && (
        <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-warn">
          {missing === 1 ? "שאלה אחת מהמשימה לא נמצאה" : `${missing} שאלות מהמשימה לא נמצאו`} – ייתכן שהקישור לא הועתק במלואו.
        </p>
      )}

      <div className="flex flex-col gap-3">
        {qs.map((q, i) => {
          const a = data.attempts[q.id];
          return (
            <Card key={q.id} className="flex items-center gap-4 p-4">
              {a?.result ? <CheckCircle2 className="size-6 shrink-0 text-ok" /> : <Circle className="size-6 shrink-0 text-line" />}
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">שאלה {i + 1}</span>
                  <SubjectChip subject={q.subject} />
                  <Tag>{q.points} נק׳</Tag>
                </div>
                <p className="truncate font-semibold">{q.topic}</p>
              </div>
              {a?.bestScore != null && <span className={`font-display text-xl font-bold ${scoreColor(a.bestScore)}`}>{a.bestScore}</span>}
              <button onClick={() => openQuestion(q.id)} className={`${a?.result ? btn.secondary : btn.primary} py-2 text-sm`}>
                {a?.result ? "לשפר" : "לפתרון"}
              </button>
            </Card>
          );
        })}
      </div>

      <button onClick={closeAssignment} className={`${btn.ghost} mt-6`}>
        <LogOut className="size-4" /> יציאה מתצוגת המשימה
      </button>
    </div>
  );
}
