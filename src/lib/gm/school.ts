"use client";

// Client hooks for the school timetable / exam calendar, and the study-plan generator.

import { useCallback, useEffect, useState } from "react";
import type { CalendarEvent, ExamCalendar, Timetable } from "./schoolTypes";
import { textMatchesSubjects, type Grade, type ProfileSubject } from "./profile";

type Status = "idle" | "loading" | "ready" | "error";

function useCachedApi<T>(url: string | null, cacheKey: string) {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (fresh: boolean) => {
      if (!url) return;
      setStatus("loading");
      setError(null);
      try {
        const res = await fetch(`${url}${fresh ? "&fresh=1" : ""}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
        setData(json as T);
        setStatus("ready");
        try {
          localStorage.setItem(cacheKey, JSON.stringify(json));
        } catch {
          /* ignore */
        }
      } catch (e) {
        // offline: fall back to the last good copy on this device
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          setData(JSON.parse(cached) as T);
          setStatus("ready");
          setError("אין חיבור לשרת – מוצג העותק האחרון שנשמר במכשיר");
        } else {
          setStatus("error");
          setError(e instanceof Error ? e.message : "שגיאה");
        }
      }
    },
    [url, cacheKey],
  );

  useEffect(() => {
    if (!url) return;
    const cached = localStorage.getItem(cacheKey);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show cached copy instantly, then refresh
    if (cached) setData(JSON.parse(cached) as T);
    load(false);
  }, [url, cacheKey, load]);

  return { data, status, error, refresh: () => load(true) };
}

export function useTimetable(grade: Grade | undefined, classNum: number | undefined) {
  const url = grade && classNum ? `/api/shahaf-schedule?grade=${encodeURIComponent(grade)}&class=${classNum}` : null;
  return useCachedApi<Timetable>(url, `gmaster:tt:${grade}${classNum}`);
}

export function useExamCalendar(grade: Grade | undefined, classNum: number | undefined) {
  const url = grade && classNum ? `/api/exam-calendar?grade=${encodeURIComponent(grade)}&class=${classNum}` : null;
  return useCachedApi<ExamCalendar>(url, `gmaster:exams:${grade}${classNum}`);
}

// ---------- dates ----------

export const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fromISO = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const daysBetween = (a: Date, b: Date) => Math.round((fromISO(toISO(b)).getTime() - fromISO(toISO(a)).getTime()) / 86400000);
export const HE_DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
export const fmtDate = (s: string) => {
  const d = fromISO(s);
  return `יום ${HE_DAYS[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}`;
};

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Time the school day ends for each weekday (0=Sunday … 5=Friday), from the timetable */
export function dayEnds(tt: Timetable | null): (string | null)[] {
  const ends: (string | null)[] = [null, null, null, null, null, null, null];
  if (!tt) return ends;
  tt.days.forEach((day, di) => {
    let last: string | null = null;
    tt.hours.forEach((h, hi) => {
      if (tt.grid[hi]?.[di]?.lessons.length) last = h.end;
    });
    if (day.index >= 0 && day.index <= 6) ends[day.index] = last;
  });
  return ends;
}

export const LATE_DAY_MIN = toMin("15:30");

// ---------- study plan ----------

export interface StudySession {
  id: string;
  date: string;
  time: string;
  minutes: number;
  examText: string;
  examDate: string;
  task: string;
  action: "study" | "bank" | "sim" | "studio";
  lateDay: boolean;
}

const TASKS: { task: string; action: StudySession["action"] }[] = [
  { task: "סקירת החומר ובניית רשימת נושאים למבחן", action: "study" },
  { task: "חזרה על מושגי מפתח במושגון ובסיכומים", action: "study" },
  { task: "יצירת כרטיסיות ובוחן מהחומר שלך בסטודיו הלמידה", action: "studio" },
  { task: "תרגול שאלות מהמאגר ובדיקה לפי מחוון", action: "bank" },
  { task: "תרגול ממוקד בשאלות שבהן איבדת נקודות", action: "bank" },
  { task: "מתכונת בתנאי בחינה – 45 דקות", action: "sim" },
  { task: "חזרה אחרונה: טעויות נפוצות ונקודות חלשות", action: "study" },
];

export function upcomingExams(
  events: CalendarEvent[],
  subjects: readonly ProfileSubject[] | null,
  today = new Date(),
  horizonDays = 45,
): CalendarEvent[] {
  const t = toISO(today);
  const end = toISO(addDays(today, horizonDays));
  return events.filter(
    (e) =>
      (e.kind === "exam" || e.kind === "submission") &&
      e.date >= t &&
      e.date <= end &&
      (!subjects || textMatchesSubjects(e.text, subjects)),
  );
}

export function buildStudyPlan(exams: CalendarEvent[], tt: Timetable | null, today = new Date()): StudySession[] {
  const ends = dayEnds(tt);
  const used = new Map<string, number>(); // date -> blocks already scheduled
  const sessions: StudySession[] = [];
  const todayISO = toISO(today);

  for (const exam of [...exams].sort((a, b) => a.date.localeCompare(b.date))) {
    const examDay = fromISO(exam.date);
    const target = exam.kind === "submission" ? 3 : Math.min(7, Math.max(5, daysBetween(today, examDay)));
    const candidates: { date: Date; late: boolean }[] = [];
    for (let back = 7; back >= 1; back--) {
      const d = addDays(examDay, -back);
      if (toISO(d) < todayISO || d.getDay() === 6) continue; // past or Saturday
      const end = ends[d.getDay()];
      candidates.push({ date: d, late: end != null && toMin(end) > LATE_DAY_MIN });
    }
    // prefer days that end early; keep chronological order
    const early = candidates.filter((c) => !c.late);
    const late = candidates.filter((c) => c.late);
    const chosen = [...early, ...late]
      .filter((c) => (used.get(toISO(c.date)) ?? 0) < 2)
      .slice(0, target)
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    chosen.forEach((c, i) => {
      const iso = toISO(c.date);
      const blocks = used.get(iso) ?? 0;
      used.set(iso, blocks + 1);
      const end = ends[c.date.getDay()];
      const base = c.late ? toMin("18:30") : Math.max(toMin("15:30"), Math.ceil(((end ? toMin(end) : toMin("14:00")) + 90) / 30) * 30);
      // spread tasks so the last session is the final review and the one before is a simulation
      const n = chosen.length;
      const prep = n >= 4 ? n - 2 : n - 1; // sessions before the simulation / final review
      const taskIdx =
        i === n - 1 ? 6 : n >= 4 && i === n - 2 ? 5 : prep <= 1 ? 0 : Math.min(4, Math.round((i * 4) / (prep - 1)));
      const t = exam.kind === "submission" ? { task: ["תכנון המטלה וחלוקה לשלבים", "כתיבת טיוטה", "עריכה והגשה"][Math.min(i, 2)], action: "studio" as const } : TASKS[taskIdx];
      sessions.push({
        id: `${exam.date}|${exam.text}|${i}`,
        date: iso,
        time: fromMin(base + blocks * 60),
        minutes: 45,
        examText: exam.text,
        examDate: exam.date,
        task: t.task,
        action: t.action,
        lateDay: c.late,
      });
    });
  }
  return sessions.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}
