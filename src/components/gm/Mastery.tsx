"use client";

import { ArrowLeft, Crosshair, TrendingUp, Trophy } from "lucide-react";
import { SKILLS, SUBJECTS } from "@/data/gmasterData";
import { skillName } from "@/lib/gm/grader";
import { pickFocusQuestion, useStore } from "@/lib/gm/store";
import { barColor, btn, Card, ProgressBar, scoreColor, SectionTitle, SubjectChip } from "./ui";

export function Mastery() {
  const { data, questions, openQuestion, toast, go } = useStore();
  const measured = SKILLS.filter((s) => data.skills[s.id] != null);
  const avg = measured.length ? Math.round(measured.reduce((s, x) => s + (data.skills[x.id] ?? 0), 0) / measured.length) : null;
  const weakest = measured.length ? [...measured].sort((a, b) => (data.skills[a.id] ?? 0) - (data.skills[b.id] ?? 0))[0] : null;

  const attempts = Object.entries(data.attempts)
    .filter(([, a]) => a.result)
    .map(([id, a]) => ({ q: questions.find((q) => q.id === id), a }))
    .filter((x) => x.q)
    .sort((x, y) => (y.a.result?.gradedAt ?? 0) - (x.a.result?.gradedAt ?? 0));

  const focus = () => {
    const { q, skill } = pickFocusQuestion(questions, data);
    toast(`אימון ממוקד: ${skillName(skill)}`, "info");
    openQuestion(q.id);
  };

  return (
    <div>
      <SectionTitle
        kicker="מפת שליטה אישית"
        title="איפה אתם עומדים בכל מיומנות"
        sub="כל תשובה שנבדקת מעדכנת את המפה. האימון הממוקד בוחר בשבילכם שאלה שמחזקת את המיומנות החלשה ביותר."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-6">
          <div className="flex flex-col gap-5">
            {SKILLS.map((s) => {
              const v = data.skills[s.id];
              const isWeak = weakest?.id === s.id;
              return (
                <div key={s.id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <div>
                      <span className="font-bold">{s.name}</span>
                      {isWeak && <span className="ms-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-bad">הכי חלש</span>}
                      <p className="text-xs text-muted">{s.hint}</p>
                    </div>
                    <span className={`font-display text-xl font-bold ${v == null ? "text-muted" : scoreColor(v)}`}>
                      {v == null ? "—" : v}
                    </span>
                  </div>
                  <ProgressBar value={v} className="h-3" />
                  {v == null && <p className="mt-1 text-xs text-muted">טרם נמדד – פתרו שאלה כדי למדוד</p>}
                </div>
              );
            })}
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="bg-gradient-to-br from-brand to-[#3354e0] p-6 text-white">
            <Crosshair className="mb-3 size-8 text-marker" />
            <h2 className="text-xl font-bold">אימון ממוקד</h2>
            <p className="mt-1 text-sm text-white/80">
              {weakest
                ? `המיומנות החלשה שלכם כרגע: ${weakest.name}. נבחר שאלה שבה יש הכי הרבה ניקוד על המיומנות הזו.`
                : "עוד אין מספיק נתונים – נתחיל משאלה שמאתגרת מיומנויות יסוד."}
            </p>
            <button onClick={focus} className={`${btn.marker} mt-4 w-full`}>
              התחילו אימון ממוקד <ArrowLeft className="size-4" />
            </button>
          </Card>
          <Card className="grid grid-cols-2 gap-3 p-5 text-center">
            <div>
              <TrendingUp className="mx-auto mb-1 size-5 text-brand" />
              <div className={`font-display text-2xl font-bold ${avg == null ? "text-muted" : scoreColor(avg)}`}>{avg ?? "—"}</div>
              <div className="text-xs text-muted">ממוצע מיומנויות</div>
            </div>
            <div>
              <Trophy className="mx-auto mb-1 size-5 text-warn" />
              <div className="font-display text-2xl font-bold">{attempts.length}</div>
              <div className="text-xs text-muted">שאלות שנבדקו</div>
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="mb-3 font-bold">התקדמות לפי מקצוע</h3>
            <div className="flex flex-col gap-3">
              {SUBJECTS.map((sub) => {
                const qs = questions.filter((q) => q.subject === sub);
                const done = qs.filter((q) => data.attempts[q.id]?.result);
                const avgS = done.length ? Math.round(done.reduce((s, q) => s + (data.attempts[q.id]?.bestScore ?? 0), 0) / done.length) : null;
                return (
                  <div key={sub} className="flex items-center gap-3">
                    <div className="w-20 shrink-0">
                      <SubjectChip subject={sub} />
                    </div>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-line/70">
                      <div className={`h-full ${avgS == null ? "" : barColor(avgS)}`} style={{ width: `${(done.length / Math.max(1, qs.length)) * 100}%` }} />
                    </div>
                    <span className="w-12 text-end text-xs text-muted">
                      {done.length}/{qs.length}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <h2 className="mb-3 mt-10 text-xl font-bold">היסטוריית תרגול</h2>
      {attempts.length === 0 ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-6">
          <p className="text-muted">עוד לא בדקתם אף תשובה. התחילו מהמאגר – זה לוקח 5 דקות.</p>
          <button onClick={() => go("bank")} className={btn.primary}>
            למאגר השאלות
          </button>
        </Card>
      ) : (
        <Card className="divide-y divide-line">
          {attempts.slice(0, 12).map(({ q, a }) => (
            <button key={q!.id} onClick={() => openQuestion(q!.id)} className="flex w-full items-center gap-3 px-5 py-3 text-start hover:bg-paper">
              <SubjectChip subject={q!.subject} />
              <span className="flex-1 truncate font-semibold">{q!.topic}</span>
              <span className="hidden text-xs text-muted sm:inline">
                {new Date(a.result!.gradedAt).toLocaleDateString("he-IL")}
              </span>
              <span className={`font-display font-bold ${scoreColor(a.result!.score)}`}>{a.result!.score}</span>
            </button>
          ))}
        </Card>
      )}
    </div>
  );
}
