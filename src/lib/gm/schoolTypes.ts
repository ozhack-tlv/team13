// Types shared by the school-data API routes and the client.

export interface TTLesson {
  subject: string;
  room?: string;
}

export type TTChangeKind = "exam" | "fill" | "free" | "event" | "other";

export interface TTChange {
  kind: TTChangeKind;
  text: string;
}

export interface TTCell {
  lessons: TTLesson[];
  changes: TTChange[];
}

export interface Timetable {
  /** live = fetched now from Shahaf; snapshot = saved copy of the real timetable; sample = class not found */
  source: "live" | "snapshot" | "sample";
  className: string;
  fetchedAt: number;
  updatedText?: string;
  days: { index: number; name: string; date?: string }[];
  hours: { num: number; start: string; end: string }[];
  /** grid[hourIndex][dayIndex] */
  grid: TTCell[][];
  note?: string;
}

export type CalendarKind = "exam" | "submission" | "holiday" | "event";

export interface CalendarEvent {
  /** ISO date yyyy-mm-dd */
  date: string;
  day: string;
  text: string;
  kind: CalendarKind;
  /** "grade" or a class label like "יא3" */
  scope: string;
  note?: string;
}

export interface ExamCalendar {
  source: "live" | "snapshot";
  fetchedAt: number;
  title: string;
  events: CalendarEvent[];
  note?: string;
}

export interface ClassList {
  source: "live" | "saved";
  fetchedAt: number;
  /** class numbers per grade: { י: [1,2,3,4,5], יא: [...], יב: [...] } */
  classes: Record<string, number[]>;
}

export interface GevaLink {
  subject: string;
  title: string;
  url: string;
}

/** One PDF on Yoel Geva's site (the questionnaire, the answers, or the full solution) */
export interface GevaDoc {
  label: string;
  url: string;
}

export interface GevaExam {
  /** short id used in the exam's URL */
  id: string;
  /** questionnaire number / name as Geva lists it */
  name: string;
  docs: GevaDoc[];
}

export interface GevaTerm {
  /** short id used in the URL, e.g. "2026-summer" */
  id: string;
  title: string;
  year: string;
  season: string;
  note?: string;
  exams: GevaExam[];
}

export interface GevaSubject {
  /** english key used in the URL, e.g. "history" */
  key: string;
  subject: string;
  url: string;
  terms: GevaTerm[];
}

export interface GevaIndex {
  source: "live" | "static";
  fetchedAt: number;
  /** where this list came from: our database, or a fresh read of Geva's site */
  from?: "database" | "geva";
  links: GevaLink[];
  subjects: GevaSubject[];
}
