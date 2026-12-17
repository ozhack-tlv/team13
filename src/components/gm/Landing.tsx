"use client";

import { ArrowLeft, Archive as ArchiveIcon, BookOpen, CalendarDays, Crosshair, FolderOpen, GraduationCap, Layers, Library, Loader2, Map as MapIcon, RotateCcw, ScanSearch, Timer } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DEMO, SKILLS, SUBJECTS } from "@/data/gmasterData";
import { pickFocusQuestion, useStore } from "@/lib/gm/store";
import { skillName } from "@/lib/gm/grader";
import { btn, Card, ProgressBar, ScoreRing, STATUS_ICON, STATUS_STYLE, SUBJECT_STYLE, SubjectChip } from "./ui";

export function Landing() {
  const { go, questions, data, openQuestion, toast } = useStore();
  const solved = Object.values(data.attempts).filter((a) => a.result).length;

  const focus = () => {
    const { q, skill } = pickFocusQuestion(questions, data);
    toast(`אימון ממוקד: ${skillName(skill)}`, "info");
    openQuestion(q.id);
  };

  return (
    <div className="flex flex-col gap-14">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-marker-soft px-3 py-1 text-sm font-semibold">
            <ScanSearch className="size-4" /> בדיקה לפי מחוון הבגרות, בשניות
          </p>
          <h1 className="text-4xl font-bold leading-[1.15] sm:text-5xl">
            תרגול לבגרות במקצועות רבי-מלל — <span className="gm-underline">שיודע בדיוק איפה אתם מאבדים נקודות</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            כותבים תשובה כמו בבחינה, ו-gmaster בודק אותה שלב אחר שלב – ציין, הצג, הסבר – ומראה מה חסר כדי להגיע לציון
            מלא. אזרחות, היסטוריה, ספרות, תנ״ך ולשון.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button onClick={() => go("bank")} className={`${btn.primary} px-5 py-3 text-lg`}>
              <Library className="size-5" /> התחל לתרגל במאגר
            </button>
            <button onClick={focus} className={`${btn.marker} px-5 py-3 text-lg`}>
              <Crosshair className="size-5" /> אימון ממוקד בחולשות
            </button>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {SUBJECTS.map((s) => (
              <SubjectChip key={s} subject={s} />
            ))}
          </div>
          {solved > 0 && (
            <p className="mt-4 text-sm text-muted">
              כבר בדקתם {solved} {solved === 1 ? "שאלה" : "שאלות"} – ההתקדמות שלכם ב
              <button onClick={() => go("mastery")} className="font-semibold text-brand underline-offset-2 hover:underline">
                מפת השליטה
              </button>
              .
            </p>
          )}
        </div>
        <LiveDemo />
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-bold">כל מה שצריך כדי להגיע מוכנים</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { icon: Library, title: "מאגר שאלות וארכיון בחינות", text: "סינון לפי מקצוע, מועד וסוג שאלה, וחיפוש חופשי בעברית.", view: "bank" as const },
            { icon: ScanSearch, title: "סביבת פתרון מפוצלת", text: "קטע מקור עם מרקר לסימון ראיות, ובונה תשובה בשלושה שלבים.", view: "workspace" as const },
            { icon: MapIcon, title: "מפת שליטה אישית", text: "חמש מיומנויות-על, וציון לכל אחת שמתעדכן אחרי כל תשובה.", view: "mastery" as const },
            { icon: BookOpen, title: "סיכומים ומושגון", text: "כרטיסיות הפוכות עם טיפים לבגרות, ודפי סיכום עם הטעויות הנפוצות.", view: "study" as const },
            { icon: Timer, title: "מתכונת בתנאי בגרות", text: "45 דקות, 3 שאלות, שמירה אוטומטית ודוח ציונים בסוף.", view: "sim" as const },
            { icon: CalendarDays, title: "מערכת ותוכנית למידה", text: "מערכת השעות ושינויי היום מתיכון עוז, לוח המבחנים של השכבה ותוכנית למידה אוטומטית.", view: "schedule" as const },
            { icon: ArchiveIcon, title: "ארכיון בגרויות", text: "בחינות ופתרונות לצפייה ולשמירה אופליין, והעלאת שאלונים רשמיים.", view: "archive" as const },
            { icon: FolderOpen, title: "המרחב האישי", text: "תיקיות, סיכומים וקבצי PDF ו-Word, עם חיפוש בכל הטקסט.", view: "space" as const },
            { icon: Layers, title: "סטודיו למידה", text: "כרטיסיות, בוחן ומצגת שנוצרים מהחומרים שלכם בלחיצה.", view: "studio" as const },
            { icon: GraduationCap, title: "מצב מורה", text: "הוספת שאלות, קישור למשימה לשליחה לכיתה ותמונת מצב כיתתית.", view: "teacher" as const },
          ].map((f) => (
            <button key={f.title} onClick={() => go(f.view)} className="group text-start">
              <Card className="h-full p-5 transition group-hover:-translate-y-0.5 group-hover:border-brand/40 group-hover:shadow-md">
                <span className="mb-3 grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                  <f.icon className="size-5" />
                </span>
                <h3 className="mb-1 font-bold">{f.title}</h3>
                <p className="text-sm text-muted">{f.text}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand opacity-0 transition group-hover:opacity-100">
                  לפתיחה <ArrowLeft className="size-4" />
                </span>
              </Card>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

type Phase = "idle" | "checking" | "done";
const CHECKS = ["מזהה את המושג בתשובה…", "בודק את עומק ההצגה התיאורטית…", "מחפש ציטוט מקטע המקור…", "מחשב ציון לפי המחוון…"];

function LiveDemo() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [checkIdx, setCheckIdx] = useState(0);
  const [shown, setShown] = useState(0);
  const [count, setCount] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const run = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase("checking");
    setCheckIdx(0);
    setShown(0);
    setCount(0);
    const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
    CHECKS.forEach((_, i) => at(i * 550, () => setCheckIdx(i)));
    at(CHECKS.length * 550, () => setPhase("done"));
    for (let i = 1; i <= DEMO.score; i++) at(CHECKS.length * 550 + i * 12, () => setCount(i));
    DEMO.steps.forEach((_, i) => at(CHECKS.length * 550 + 300 + i * 350, () => setShown(i + 1)));
  };

  return (
    <Card className="overflow-hidden shadow-xl shadow-brand/5">
      <div className="flex items-center justify-between border-b border-line bg-paper/60 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-ok" />
          </span>
          <span className="text-sm font-bold">הדגמה חיה</span>
        </div>
        <div className="flex items-center gap-2">
          <SubjectChip subject={DEMO.subject} />
          <span className="hidden text-xs text-muted sm:inline">{DEMO.topic}</span>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-5">
        <div className={`rounded-xl p-3 text-sm leading-relaxed ${SUBJECT_STYLE[DEMO.subject].soft}`}>
          <span className="mb-1 block text-xs font-bold text-muted">קטע מקור</span>
          {DEMO.source}
        </div>
        <p className="text-sm font-semibold">{DEMO.prompt}</p>

        {phase !== "done" ? (
          <>
            <div className="whitespace-pre-line rounded-xl border border-line bg-white p-3 text-sm leading-relaxed">
              <span className="mb-1 block text-xs font-bold text-muted">תשובת התלמיד/ה</span>
              {DEMO.answer}
            </div>
            {phase === "checking" ? (
              <div className="flex items-center gap-3 rounded-xl bg-brand-soft p-3 text-sm font-semibold text-brand">
                <Loader2 className="size-4 animate-spin" />
                {CHECKS[checkIdx]}
                <div className="ms-auto h-1.5 w-24 overflow-hidden rounded-full bg-white">
                  <div className="h-full bg-brand transition-all duration-500" style={{ width: `${((checkIdx + 1) / CHECKS.length) * 100}%` }} />
                </div>
              </div>
            ) : (
              <button onClick={run} className={`${btn.primary} w-full py-3 text-lg`}>
                <ScanSearch className="size-5" /> בדוק תשובה
              </button>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <ScoreRing score={count} size={96} />
              <div>
                <p className="font-display text-lg font-bold">{count}/100 – כמעט שם!</p>
                <p className="text-sm text-muted">רוב הנקודות הלכו לאיבוד בשלב ההצגה. כך מחזירים אותן:</p>
              </div>
            </div>
            <ul className="flex flex-col gap-2">
              {DEMO.steps.map((s, i) => (
                <li
                  key={s.label}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-sm transition-all duration-300 ${STATUS_STYLE[s.status]} ${
                    i < shown ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                  }`}
                >
                  <span className="text-base">{STATUS_ICON[s.status]}</span>
                  <div className="flex-1">
                    <span className="font-bold">{s.label}</span> · {s.text}
                  </div>
                  <span className="font-display font-bold">
                    {s.earned}/{s.max}
                  </span>
                </li>
              ))}
            </ul>
            <div className={`grid gap-2 transition-opacity duration-500 sm:grid-cols-3 ${shown >= 3 ? "opacity-100" : "opacity-0"}`}>
              {DEMO.skills.map((sk) => {
                const up = sk.after >= sk.before;
                return (
                  <div key={sk.id} className="rounded-xl bg-paper p-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                      <span>{SKILLS.find((x) => x.id === sk.id)?.name}</span>
                      <span className={up ? "text-ok" : "text-bad"}>
                        {up ? "▲" : "▼"} {Math.abs(sk.after - sk.before)}
                      </span>
                    </div>
                    <ProgressBar value={shown >= 3 ? sk.after : sk.before} />
                  </div>
                );
              })}
            </div>
            <button onClick={run} className={`${btn.ghost} self-start`}>
              <RotateCcw className="size-4" /> הרץ שוב את ההדגמה
            </button>
          </div>
        )}
      </div>
    </Card>
  );
}
