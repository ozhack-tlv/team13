// Student profile: grade, classroom and subjects. Used for global filtering.

export type Grade = "י" | "יא" | "יב";
export const GRADES: { id: Grade; label: string }[] = [
  { id: "י", label: "י'" },
  { id: "יא", label: 'י"א' },
  { id: "יב", label: 'י"ב' },
];

export const PROFILE_SUBJECTS = [
  "מתמטיקה",
  "אנגלית",
  "פיזיקה",
  "כימיה",
  "ביולוגיה",
  "אזרחות",
  "היסטוריה",
  "ספרות",
  "תנ״ך",
  "לשון",
  "גיאוגרפיה",
  "פסיכולוגיה/סוציולוגיה",
] as const;
export type ProfileSubject = (typeof PROFILE_SUBJECTS)[number];

export interface Profile {
  name: string;
  grade: Grade;
  classNum: number;
  subjects: ProfileSubject[];
}

export const gradeLabel = (g: Grade) => GRADES.find((x) => x.id === g)?.label ?? g;
export const classLabel = (p: Pick<Profile, "grade" | "classNum">) => `${gradeLabel(p.grade)} ${p.classNum}`;

/** Words that identify a subject inside free text (timetable lessons, exam calendar rows) */
const SUBJECT_PATTERNS: Record<ProfileSubject, RegExp> = {
  מתמטיקה: /מתמטיקה|מתמט׳|מתמט'/,
  אנגלית: /אנגלית/,
  פיזיקה: /פיזיקה|פיסיקה/,
  כימיה: /כימיה/,
  ביולוגיה: /ביולוגיה/,
  אזרחות: /אזרחות/,
  היסטוריה: /היסטוריה/,
  ספרות: /ספרות/,
  "תנ״ך": /תנ["״']?ך|תנך/,
  לשון: /לשון|עברית/,
  גיאוגרפיה: /גיאוגרפיה|גאוגרפיה/,
  "פסיכולוגיה/סוציולוגיה": /פסיכולוגיה|סוציולוגיה/,
};

export function subjectsInText(text: string): ProfileSubject[] {
  return PROFILE_SUBJECTS.filter((s) => SUBJECT_PATTERNS[s].test(text));
}

export function textMatchesSubjects(text: string, subjects: readonly ProfileSubject[]): boolean {
  return subjects.some((s) => SUBJECT_PATTERNS[s].test(text));
}
