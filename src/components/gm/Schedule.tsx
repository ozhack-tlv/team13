"use client";

import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileWarning,
  Info,
  Library,
  PartyPopper,
  RefreshCw,
  Sparkles,
  Timer,
  UserRound,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { classLabel, textMatchesSubjects } from "@/lib/gm/profile";
import { buildStudyPlan, dayEnds, daysBetween, fmtDate, fromISO, LATE_DAY_MIN, toISO, upcomingExams, useExamCalendar, useTimetable, type StudySession } from "@/lib/gm/school";
import type { CalendarEvent, Timetable, TTChange } from "@/lib/gm/schoolTypes";
import { useStore, type View } from "@/lib/gm/store";
import { ProfileFilterBar } from "./Profile";
import { btn, Card, SectionTitle } from "./ui";

type Tab = "timetable" | "exams" | "plan";
const SHEET_URL = "https://docs.google.com/spreadsheets/d/1XoUWikdGUVNw0TyxCWuSI_QQLGw_XLBvWdsVgMM9Kc8";

export function Schedule() {
  const { data, setProfileOpen, filterSubjects } = useStore();
  const p = data.profile;
  const tt = useTimetable(p?.grade, p?.classNum);
  const cal = useExamCalendar(p?.grade, p?.classNum);
  const [tab, setTab] = useState<Tab>("plan");

  const subjects = filterSubjects as Parameters<typeof upcomingExams>[1];
  const exams = useMemo(() => (cal.data ? upcomingExams(cal.data.events, subjects) : []), [cal.data, subjects]);
  const plan = useMemo(() => buildStudyPlan(exams, tt.data), [exams, tt.data]);

  if (!p) {
    return (
      <div>
        <SectionTitle kicker="מערכת ותוכנית למידה" title="קודם, ספרו לנו באיזו כיתה אתם" />
        <Card className="grid place-items-center gap-3 p-10 text-center">
          <CalendarDays className="size-12 text-brand" />
          <p className="max-w-md text-muted">
            כדי למשוך את מערכת השעות מתיכון עוז ואת לוח המבחנים של השכבה, צריך לדעת שכבה וכיתה. זה לוקח 10 שניות.
          </p>
          <button onClick={() => setProfileOpen(true)} className={btn.primary}>
            <UserRound className="size-4" /> הגדרת פרופיל
          </button>
        </Card>
      </div>
    );
  }

  const today = tt.data ? todayColumn(tt.data) : -1;
  const todayChanges = today >= 0 && tt.data ? tt.data.grid.flatMap((row, hi) => row[today]?.changes.map((c) => ({ ...c, hour: tt.data!.hours[hi] })) ?? []) : [];

  return (
    <div>
      <SectionTitle
        kicker="מערכת ותוכנית למידה"
        title={`מערכת שעות — תיכון עוז · ${classLabel(p)}`}
        sub="מערכת השעות ושינויי היום מאתר שחף, לוח המבחנים מהגיליון של השכבה, ותוכנית למידה שנבנית מהם אוטומטית."
      />
      <ProfileFilterBar what="לוח המבחנים" />

      {/* Today's changes */}
      <Card className="mb-6 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-bold">
            <CalendarClock className="size-5 text-brand" /> שינויי מערכת להיום
          </h2>
          <div className="flex items-center gap-2">
            {tt.data && <SourceBadge source={tt.data.source} />}
            <button onClick={tt.refresh} disabled={tt.status === "loading"} className={`${btn.secondary} py-1.5 text-sm`}>
              <RefreshCw className={`size-4 ${tt.status === "loading" ? "animate-spin" : ""}`} /> עדכן מערכת
            </button>
          </div>
        </div>
        {tt.status === "loading" && !tt.data ? (
          <Skeleton lines={2} />
        ) : today < 0 ? (
          <p className="text-sm text-muted">היום אין לימודים לפי המערכת. 🎉</p>
        ) : todayChanges.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-ok">
            <CheckCircle2 className="size-4" /> אין שינויים במערכת להיום
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {todayChanges.map((c, i) => (
              <ChangeItem key={i} change={c} hour={c.hour.num} highlight={!!filterSubjects && textMatchesSubjects(c.text, p.subjects)} />
            ))}
          </ul>
        )}
        {(tt.data?.note || tt.error) && (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-warn">
            <Info className="size-4 shrink-0" /> {tt.data?.note ?? tt.error}
          </p>
        )}
        {tt.data?.updatedText && <p className="mt-2 text-xs text-muted">שחף · {tt.data.updatedText}</p>}
      </Card>

      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto">
        {(
          [
            ["plan", "תוכנית למידה אוטומטית", Sparkles, plan.length],
            ["exams", "לוח מבחנים סמסטריאלי", CalendarDays, exams.length],
            ["timetable", "מערכת שבועית", Timer, null],
          ] as [Tab, string, React.ElementType, number | null][]
        ).map(([id, label, Icon, count]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 font-semibold transition ${
              tab === id ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-brand/40"
            }`}
          >
            <Icon className="size-4" /> {label}
            {count != null && <span className={`rounded-full px-1.5 text-xs ${tab === id ? "bg-white/20" : "bg-paper"}`}>{count}</span>}
          </button>
        ))}
      </div>

      {tab === "timetable" && <WeekGrid tt={tt.data} loading={tt.status === "loading" && !tt.data} subjects={p.subjects} today={today} />}
      {tab === "exams" && <ExamList cal={cal} exams={exams} />}
      {tab === "plan" && <PlanView plan={plan} exams={exams} loading={(cal.status === "loading" && !cal.data) || (tt.status === "loading" && !tt.data)} tt={tt.data} />}
    </div>
  );
}

function todayColumn(tt: Timetable): number {
  const now = new Date();
  const dm = `${now.getDate()}.${now.getMonth() + 1}`;
  const byDate = tt.days.findIndex((d) => d.date === dm);
  if (byDate >= 0) return byDate;
  if (tt.source === "live") return -1; // live week doesn't include today
  return tt.days.findIndex((d) => d.index === now.getDay());
}

function SourceBadge({ source }: { source: Timetable["source"] | "live" | "snapshot" }) {
  const map = {
    live: ["bg-green-50 text-ok", "מחובר · עדכני"],
    snapshot: ["bg-amber-50 text-warn", "עותק שמור"],
    sample: ["bg-red-50 text-bad", "מערכת לדוגמה"],
  } as const;
  const [cls, label] = map[source];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{label}</span>;
}

const CHANGE_STYLE: Record<TTChange["kind"], { icon: React.ElementType; cls: string; label: string }> = {
  exam: { icon: FileWarning, cls: "border-violet-200 bg-violet-50 text-violet-900", label: "מבחן" },
  fill: { icon: ArrowLeftRight, cls: "border-blue-200 bg-blue-50 text-blue-900", label: "החלפה" },
  free: { icon: XCircle, cls: "border-green-200 bg-green-50 text-green-900", label: "ביטול" },
  event: { icon: PartyPopper, cls: "border-amber-200 bg-amber-50 text-amber-900", label: "אירוע" },
  other: { icon: Info, cls: "border-line bg-paper text-ink", label: "שינוי" },
};

function ChangeItem({ change, hour, highlight }: { change: TTChange; hour: number; highlight?: boolean }) {
  const s = CHANGE_STYLE[change.kind];
  return (
    <li className={`flex items-start gap-2 rounded-xl border p-2.5 text-sm ${s.cls} ${highlight ? "ring-2 ring-marker" : ""}`}>
      <s.icon className="mt-0.5 size-4 shrink-0" />
      <span>
        <b>
          שעה {hour} · {s.label}:
        </b>{" "}
        {change.text}
      </span>
    </li>
  );
}

function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="flex animate-pulse flex-col gap-2" aria-label="טוען">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-4 rounded bg-line/70" style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}

// ---------- weekly grid ----------

function WeekGrid({ tt, loading, subjects, today }: { tt: Timetable | null; loading: boolean; subjects: string[]; today: number }) {
  const [day, setDay] = useState(() => Math.max(0, today));
  if (loading || !tt) return <Card className="p-6"><Skeleton lines={8} /></Card>;
  const ends = dayEnds(tt);
  const mine = (s: string) => textMatchesSubjects(s, subjects as never);
  const lastRow = tt.hours.reduce((m, _, hi) => (tt.grid[hi].some((c) => c.lessons.length || c.changes.length) ? hi : m), 0);
  const rows = tt.hours.map((h, hi) => ({ h, hi })).filter(({ hi }) => hi <= lastRow && (hi > 0 || tt.grid[0].some((c) => c.lessons.length)));

  return (
    <>
      {/* desktop grid */}
      <Card className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px] table-fixed text-sm">
          <thead>
            <tr className="border-b border-line bg-paper">
              <th className="w-16 p-2 text-start text-xs text-muted">שעה</th>
              {tt.days.map((d, di) => (
                <th key={di} className={`p-2 text-start ${di === today ? "bg-marker-soft" : ""}`}>
                  <div className="font-bold">{d.name.replace("יום ", "")}</div>
                  <div className="text-xs font-normal text-muted">
                    {d.date ?? ""} {ends[d.index] && `· עד ${ends[d.index]}`}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ h, hi }) => (
              <tr key={hi} className="border-b border-line align-top last:border-0">
                <td className="p-2 text-xs text-muted">
                  <b className="text-ink">{h.num}</b>
                  <br />
                  {h.start}
                </td>
                {tt.days.map((_, di) => {
                  const cell = tt.grid[hi][di];
                  return (
                    <td key={di} className={`p-1.5 ${di === today ? "bg-marker-soft/40" : ""}`}>
                      <div className="flex flex-col gap-1">
                        {cell.lessons.slice(0, 3).map((l, i) => (
                          <span
                            key={i}
                            className={`truncate rounded-md px-1.5 py-1 text-xs ${mine(l.subject) ? "bg-brand font-bold text-white" : "bg-paper"}`}
                            title={`${l.subject}${l.room ? ` · ${l.room}` : ""}`}
                          >
                            {l.subject}
                          </span>
                        ))}
                        {cell.lessons.length > 3 && <span className="text-[11px] text-muted">+{cell.lessons.length - 3} קבוצות</span>}
                        {cell.changes.slice(0, 2).map((c, i) => (
                          <span key={`c${i}`} className={`truncate rounded-md border px-1.5 py-0.5 text-[11px] ${CHANGE_STYLE[c.kind].cls}`} title={c.text}>
                            {CHANGE_STYLE[c.kind].label}: {c.text}
                          </span>
                        ))}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* mobile: one day at a time */}
      <div className="md:hidden">
        <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
          {tt.days.map((d, di) => (
            <button
              key={di}
              onClick={() => setDay(di)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${day === di ? "bg-brand text-white" : di === today ? "bg-marker-soft" : "bg-white"}`}
            >
              {d.name.replace("יום ", "")}
            </button>
          ))}
        </div>
        <Card className="divide-y divide-line">
          {rows
            .filter(({ hi }) => tt.grid[hi][day]?.lessons.length || tt.grid[hi][day]?.changes.length)
            .map(({ h, hi }) => (
              <div key={hi} className="flex gap-3 p-3">
                <div className="w-12 shrink-0 text-xs text-muted">
                  <b className="text-ink">{h.num}</b>
                  <br />
                  {h.start}
                </div>
                <div className="flex flex-1 flex-wrap gap-1">
                  {tt.grid[hi][day].lessons.map((l, i) => (
                    <span key={i} className={`rounded-md px-2 py-1 text-xs ${mine(l.subject) ? "bg-brand font-bold text-white" : "bg-paper"}`}>
                      {l.subject}
                    </span>
                  ))}
                  {tt.grid[hi][day].changes.map((c, i) => (
                    <span key={`c${i}`} className={`w-full rounded-md border px-2 py-1 text-xs ${CHANGE_STYLE[c.kind].cls}`}>
                      {CHANGE_STYLE[c.kind].label}: {c.text}
                    </span>
                  ))}
                </div>
              </div>
            ))}
        </Card>
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted">
        <span className="inline-block size-3 rounded bg-brand" /> מקצועות מהפרופיל שלכם · מקור: tichonoz.shahaf.site
      </p>
    </>
  );
}

// ---------- exam list ----------

function ExamList({ cal, exams }: { cal: ReturnType<typeof useExamCalendar>; exams: CalendarEvent[] }) {
  const { data } = useStore();
  const [showAllEvents, setShowAllEvents] = useState(false);
  const todayISO = toISO(new Date());
  const all = cal.data?.events.filter((e) => e.date >= todayISO) ?? [];
  const list = showAllEvents ? all : exams;

  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-bold">{cal.data?.title ?? "לוח מבחנים"}</h2>
          <p className="text-xs text-muted">מקור: הגיליון הציבורי של בית הספר</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {cal.data && <SourceBadge source={cal.data.source} />}
          <button onClick={cal.refresh} disabled={cal.status === "loading"} className={`${btn.secondary} py-1.5 text-sm`}>
            <RefreshCw className={`size-4 ${cal.status === "loading" ? "animate-spin" : ""}`} /> סנכרן גיליון עכשיו
          </button>
          <a href={SHEET_URL} target="_blank" rel="noreferrer" className={btn.ghost}>
            <ExternalLink className="size-4" /> לגיליון
          </a>
        </div>
      </div>
      {(cal.data?.note || cal.error) && (
        <p className="mb-3 flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-warn">
          <Info className="size-4 shrink-0" /> {cal.data?.note ?? cal.error}
        </p>
      )}
      <label className="mb-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={showAllEvents} onChange={(e) => setShowAllEvents(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />
        הצג את כל האירועים בלוח (לא רק מבחנים במקצועות שלי)
      </label>
      {cal.status === "loading" && !cal.data ? (
        <Skeleton lines={6} />
      ) : list.length === 0 ? (
        <p className="rounded-xl bg-paper p-6 text-center text-muted">אין מבחנים קרובים במקצועות שבחרתם בפרופיל. 🎉</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map((e, i) => {
            const days = daysBetween(new Date(), fromISO(e.date));
            const isMine = data.profile ? textMatchesSubjects(e.text, data.profile.subjects) : false;
            return (
              <li key={i} className={`flex items-center gap-3 rounded-xl border p-3 ${isMine ? "border-brand/30 bg-brand-soft/40" : "border-line"}`}>
                <div className="w-16 shrink-0 text-center">
                  <div className="font-display text-xl font-bold">{fromISO(e.date).getDate()}.{fromISO(e.date).getMonth() + 1}</div>
                  <div className="text-xs text-muted">{e.day}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{e.text}</p>
                  <p className="text-xs text-muted">
                    {e.kind === "exam" ? "מבחן" : e.kind === "submission" ? "הגשה" : e.kind === "holiday" ? "חופשה" : "אירוע"}
                    {e.scope !== "grade" && ` · לכיתה ${e.scope}`}
                    {e.note && ` · ${e.note}`}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${days <= 3 ? "bg-red-50 text-bad" : days <= 7 ? "bg-amber-50 text-warn" : "bg-paper text-muted"}`}>
                  {days === 0 ? "היום" : days === 1 ? "מחר" : `בעוד ${days} ימים`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

// ---------- plan ----------

const ACTION: Record<StudySession["action"], { view: View; label: string; icon: React.ElementType }> = {
  study: { view: "study", label: "לסיכומים", icon: BookOpen },
  bank: { view: "bank", label: "למאגר", icon: Library },
  sim: { view: "sim", label: "למתכונת", icon: Timer },
  studio: { view: "studio", label: "לסטודיו", icon: Sparkles },
};

function PlanView({ plan, exams, loading, tt }: { plan: StudySession[]; exams: CalendarEvent[]; loading: boolean; tt: Timetable | null }) {
  const { data, toggleStudy, go, toast } = useStore();
  if (loading) return <Card className="p-6"><Skeleton lines={6} /></Card>;
  if (exams.length === 0) {
    return (
      <Card className="grid place-items-center gap-2 p-10 text-center">
        <PartyPopper className="size-10 text-ok" />
        <p className="font-semibold">אין מבחנים קרובים במקצועות שלכם ב-45 הימים הקרובים</p>
        <p className="text-sm text-muted">כשיופיע מבחן בגיליון השכבה, התוכנית תיבנה כאן אוטומטית.</p>
      </Card>
    );
  }
  const done = plan.filter((s) => data.studyDone?.[s.id]).length;
  const byDate = plan.reduce<Record<string, StudySession[]>>((acc, s) => ((acc[s.date] ??= []).push(s), acc), {});
  const ends = dayEnds(tt);
  const lateDays = ends.map((e, i) => (e && Number(e.split(":")[0]) * 60 + Number(e.split(":")[1]) > LATE_DAY_MIN ? i : -1)).filter((i) => i >= 0);
  const todayISO = toISO(new Date());

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-4">
        {Object.entries(byDate).map(([date, sessions]) => (
          <Card key={date} className={`p-4 ${date === todayISO ? "ring-2 ring-marker" : ""}`}>
            <h3 className="mb-3 flex items-center gap-2 font-bold">
              {fmtDate(date)} {date === todayISO && <span className="rounded-full bg-marker px-2 py-0.5 text-xs">היום</span>}
            </h3>
            <ul className="flex flex-col gap-2">
              {sessions.map((s) => {
                const isDone = !!data.studyDone?.[s.id];
                const a = ACTION[s.action];
                return (
                  <li key={s.id} className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 transition ${isDone ? "border-ok/30 bg-green-50/60" : "border-line"}`}>
                    <button
                      onClick={() => {
                        toggleStudy(s.id);
                        if (!isDone) toast("כל הכבוד! עוד מפגש למידה הושלם 💪");
                      }}
                      aria-pressed={isDone}
                      aria-label={isDone ? "סימון כלא הושלם" : "סימון כהושלם"}
                      className="shrink-0"
                    >
                      {isDone ? <CheckCircle2 className="size-6 text-ok" /> : <Circle className="size-6 text-line hover:text-brand" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`font-semibold ${isDone ? "text-muted line-through" : ""}`}>{s.task}</p>
                      <p className="text-xs text-muted">
                        {s.time} · {s.minutes} דק׳ · לקראת: {s.examText} ({fmtDate(s.examDate)})
                        {s.lateDay && " · יום ארוך – שובץ בערב"}
                      </p>
                    </div>
                    <button onClick={() => go(a.view)} className={`${btn.ghost} shrink-0`}>
                      <a.icon className="size-4" /> {a.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
      <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <Card className="p-5">
          <p className="text-sm text-muted">התקדמות בתוכנית</p>
          <p className="font-display text-3xl font-bold">
            {done}/{plan.length}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-line/70">
            <div className="h-full bg-ok transition-all" style={{ width: `${plan.length ? (done / plan.length) * 100 : 0}%` }} />
          </div>
        </Card>
        <Card className="p-5 text-sm">
          <h3 className="mb-2 font-bold">איך התוכנית נבנית?</h3>
          <ul className="flex flex-col gap-1.5 text-muted">
            <li>• 5–7 מפגשים של 45 דקות בשבוע שלפני כל מבחן.</li>
            <li>• המפגשים משובצים אחר הצהריים, שעה וחצי אחרי סוף יום הלימודים לפי מערכת שחף.</li>
            <li>• ימים שבהם מסיימים אחרי 15:30 נדחים לסוף התור{lateDays.length > 0 && ` (אצלכם: ${lateDays.map((d) => ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳"][d]).join(", ")})`}.</li>
            <li>• שבת נשארת חופשית.</li>
          </ul>
        </Card>
        {plan.length < exams.length * 3 && (
          <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-warn">
            <AlertTriangle className="size-4 shrink-0" /> חלק מהמבחנים קרובים מאוד, ולכן נשארו להם פחות ימי הכנה.
          </p>
        )}
      </div>
    </div>
  );
}
