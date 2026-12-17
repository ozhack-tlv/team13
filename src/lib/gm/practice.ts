// Logic of the exercise practice: which exercises a student sees, building a session,
// checking an answer, progress per subject, and creating more exercises with a language model.

import { DIFFICULTIES, type Difficulty, type Exercise, type ExerciseGrade, type ExerciseSubject, type ExerciseType, type ExerciseUnits, type Flashcard } from "@/data/exercises/types";
import { callLLM, parseJsonLoose, type AiConfig } from "./grader";
import type { Grade, Profile } from "./profile";
import type { CardLevel, PracticeState } from "./store";
import { aiFlashcards, localFlashcards, localQuiz, type GenCard, type StudySource } from "./studioGen";

export const GRADE_TO_EXERCISE: Record<Grade, ExerciseGrade> = { י: "י'", יא: 'י"א', יב: 'י"ב' };
const RANK: Record<ExerciseGrade, number> = { "י'": 1, 'י"א': 2, 'י"ב': 3 };

/**
 * The exercises that belong to this student: their subjects, and material taught up to their grade
 * (a 12th grader is also examined on 10th and 11th grade material).
 */
export function poolFor<T extends { grade: ExerciseGrade; subject: ExerciseSubject }>(all: T[], profile: Profile | undefined, showAll: boolean | undefined): T[] {
  if (!profile) return all;
  const max = RANK[GRADE_TO_EXERCISE[profile.grade]];
  const subjects = new Set<string>(profile.subjects);
  return all.filter((e) => RANK[e.grade] <= max && (showAll || subjects.has(e.subject)));
}

export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** shuffled, with exercises the student has not solved yet first */
export function pick(list: Exercise[], results: PracticeState["results"], count: number): Exercise[] {
  const fresh = shuffle(list.filter((e) => !results[e.id]?.ok));
  const solved = shuffle(list.filter((e) => results[e.id]?.ok));
  return [...fresh, ...solved].slice(0, count);
}

// ---------- checking ----------

function clean(s: string): string {
  return s
    .replace(/\$/g, "")
    .replace(/\\(left|right|,|;|!| )/g, "")
    .replace(/\\cdot|\\times/g, "*")
    .replace(/[\s‎‏]+/g, "")
    .replace(/[.,;:!?״"'׳`]+$/g, "")
    .replace(/[״"׳']/g, "")
    .toLowerCase();
}

/** true / false when the answer can be judged automatically, null when the student has to compare with the solution */
export function checkAnswer(ex: Exercise, answer: string): boolean | null {
  if (ex.type === "multiple_choice") return answer === ex.correctAnswer;
  const given = clean(answer);
  if (!given) return false;
  const accepted = [ex.correctAnswer, ...(ex.acceptedAnswers ?? [])].map(clean).filter(Boolean);
  if (accepted.includes(given)) return true;
  return null;
}

// ---------- progress ----------

export interface SubjectStat {
  subject: ExerciseSubject;
  total: number;
  done: number;
  weakTopics: string[];
}

export function subjectStats(pool: Exercise[], results: PracticeState["results"]): SubjectStat[] {
  const bySubject = new Map<ExerciseSubject, Exercise[]>();
  for (const e of pool) bySubject.set(e.subject, [...(bySubject.get(e.subject) ?? []), e]);
  return [...bySubject.entries()].map(([subject, list]) => {
    const topics = new Map<string, { tried: number; wrong: number }>();
    for (const e of list) {
      const r = results[e.id];
      if (!r) continue;
      const t = topics.get(e.topic) ?? { tried: 0, wrong: 0 };
      t.tried++;
      if (!r.ok) t.wrong++;
      topics.set(e.topic, t);
    }
    const weakTopics = [...topics.entries()]
      .filter(([, t]) => t.wrong > 0 && t.wrong / t.tried >= 0.4)
      .sort((a, b) => b[1].wrong - a[1].wrong)
      .slice(0, 3)
      .map(([name]) => name);
    return { subject, total: list.length, done: list.filter((e) => results[e.id]?.ok).length, weakTopics };
  });
}

export const mistakesOf = (all: Exercise[], results: PracticeState["results"]) => all.filter((e) => results[e.id] && !results[e.id].ok);

// ---------- sessions ----------

export type PracticeMode = "topic" | "quick" | "marathon" | "mistakes" | "bookmarks" | "weak" | "generated";

export interface Session {
  mode: PracticeMode;
  title: string;
  exercises: Exercise[];
  /** exam conditions: a clock, no hints, answers are checked only at the end */
  exam: boolean;
  /** seconds for the whole session (exam mode) */
  seconds?: number;
}

export const MARATHON_COUNT = 10;
const SECONDS_PER_QUESTION = 150;

export function marathonSession(pool: Exercise[], results: PracticeState["results"], subject: ExerciseSubject | "all"): Session {
  const inSubject = pool.filter((e) => subject === "all" || e.subject === subject);
  let list = pick(inSubject.filter((e) => e.difficulty === "רמת בגרות"), results, MARATHON_COUNT);
  // a small bank: complete with the next level down
  if (list.length < MARATHON_COUNT) {
    const more = pick(inSubject.filter((e) => e.difficulty === "תרגול"), results, MARATHON_COUNT - list.length);
    list = [...list, ...more];
  }
  return { mode: "marathon", title: "מרתון בגרות", exercises: list, exam: true, seconds: list.length * SECONDS_PER_QUESTION };
}

// ---------- more exercises from a language model ----------

/** study units of generated content: the level the student chose where there is one, 5 in the sciences */
export function unitsFor(subject: ExerciseSubject, chosen?: ExerciseUnits): ExerciseUnits {
  if (subject === "מתמטיקה" || subject === "אנגלית") return chosen ?? null;
  return subject === "פיזיקה" || subject === "כימיה" || subject === "ביולוגיה" ? 5 : null;
}

/** how a language model should write text for this subject */
function writingRules(subject: ExerciseSubject): string {
  if (subject === "אנגלית") return "השאלה והאפשרויות באנגלית תקנית; הרמזים וההסבר בעברית. אם השאלה נשענת על קטע קריאה, כלול אותו בגוף השאלה. שורה ריקה בין פסקאות. בלי Markdown ובלי סימני דולר.";
  if (subject === "מתמטיקה" || subject === "פיזיקה" || subject === "כימיה" || subject === "ביולוגיה") return "עברית תקנית וברורה. כל נוסחה, משתנה או גודל עם יחידות נכתב ב-LaTeX בין סימני דולר בודדים, ונוסחה בשורה נפרדת בין שני זוגות של סימני דולר. בלי אותיות עבריות בתוך נוסחה. שורה ריקה בין פסקאות. בלי Markdown.";
  return "עברית תקנית וברורה. אם השאלה נשענת על קטע מקור (פסוק, שיר, מסמך), צטט אותו בגוף השאלה. שורה ריקה בין פסקאות. בלי Markdown.";
}

export interface GenerateRequest {
  subject: ExerciseSubject;
  grade: ExerciseGrade;
  /** 3 / 4 / 5 where the student chose a level */
  units?: ExerciseUnits;
  count: number;
  topic?: string;
  /** text of a saved exam or of the student's files; the exercises are based on it */
  sourceText?: string;
  sourceName?: string;
}

const TYPES: ExerciseType[] = ["multiple_choice", "open_guided"];
const newId = () => `gen-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Keeps only well-formed exercises, and fills the fields the student chose (never trusts them from the model) */
export function sanitizeGenerated(raw: unknown, req: GenerateRequest): Exercise[] {
  const list = Array.isArray(raw) ? raw : ((raw as { exercises?: unknown })?.exercises ?? []);
  if (!Array.isArray(list)) return [];
  const out: Exercise[] = [];
  for (const item of list as Record<string, unknown>[]) {
    if (!item || typeof item !== "object") continue;
    const type = TYPES.includes(item.type as ExerciseType) ? (item.type as ExerciseType) : "multiple_choice";
    const question = str(item.question);
    const correctAnswer = str(item.correctAnswer);
    const fullSolution = str(item.fullSolution);
    const hints = Array.isArray(item.hints) ? item.hints.map(str).filter(Boolean) : [];
    if (!question || !correctAnswer || !fullSolution || hints.length < 2) continue;
    const options = Array.isArray(item.options) ? item.options.map(str).filter(Boolean) : [];
    if (type === "multiple_choice" && (options.length < 3 || !options.includes(correctAnswer))) continue;
    // keep four options, and never drop the correct one
    const four = options.slice(0, 4);
    if (!four.includes(correctAnswer)) four[3] = correctAnswer;
    out.push({
      id: newId(),
      subject: req.subject,
      grade: req.grade,
      units: unitsFor(req.subject, req.units),
      topic: str(item.topic) || req.topic || req.sourceName || "תרגילים שנוצרו",
      subtopic: str(item.subtopic) || "כללי",
      difficulty: DIFFICULTIES.includes(item.difficulty as Difficulty) ? (item.difficulty as Difficulty) : "תרגול",
      type,
      question,
      options: type === "multiple_choice" ? four : undefined,
      correctAnswer,
      acceptedAnswers: Array.isArray(item.acceptedAnswers) ? item.acceptedAnswers.map(str).filter(Boolean).slice(0, 6) : undefined,
      hints: [hints[0], hints[1]],
      fullSolution,
      generated: true,
    });
  }
  return out.slice(0, req.count);
}

function buildPrompt(req: GenerateRequest): string {
  const base = req.sourceText
    ? `התרגילים חייבים להתבסס רק על החומר הבא (${req.sourceName ?? "חומר של התלמיד"}):\n"""\n${req.sourceText.slice(0, 12000)}\n"""`
    : `הנושא: ${req.topic}.`;
  return `אתה כותב תרגילים לבגרות בישראל במקצוע ${req.subject}, לכיתה ${req.grade}${req.units ? `, ברמת ${req.units} יחידות לימוד` : ""}.
${base}

כתוב ${req.count} תרגילים שונים זה מזה, ברמות קושי שונות, בסגנון שאלות בגרות. ודא שכל תשובה נכונה.
החזר JSON בלבד, במבנה: {"exercises": [ ... ]} כאשר כל תרגיל הוא אובייקט עם השדות:
- "topic": נושא, "subtopic": תת-נושא
- "difficulty": אחד מ: "בסיסי", "תרגול", "רמת בגרות"
- "type": "multiple_choice" (שאלה אמריקאית), "open_guided" (שאלה פתוחה עם תשובה סופית קצרה)
- "question": נוסח השאלה
- "options": רק ב-multiple_choice, בדיוק 4 אפשרויות
- "correctAnswer": ב-multiple_choice זהה תו-לתו לאחת האפשרויות; אחרת התשובה הסופית הקצרה
- "acceptedAnswers": רק בשאלה פתוחה, דרכים נוספות לכתוב את אותה תשובה (טקסט פשוט)
- "hints": מערך של בדיוק 2 רמזים, השני מכוון יותר מהראשון, ואף אחד מהם לא מגלה את התשובה
- "fullSolution": פתרון מלא והסבר, שלב אחר שלב

כללי כתיבה: ${writingRules(req.subject)}`;
}

export async function generateWithModel(cfg: AiConfig, req: GenerateRequest): Promise<Exercise[]> {
  const raw = await callLLM(cfg, buildPrompt(req));
  return sanitizeGenerated(parseJsonLoose<unknown>(raw), req);
}

/** Without a language model: basic multiple-choice questions taken straight from the student's text */
export function generateFromText(sources: StudySource[], req: GenerateRequest): Exercise[] {
  const out: Exercise[] = [];
  for (const q of localQuiz(sources)) {
    if (q.type !== "mcq" || !q.options || q.correct == null || !q.options[q.correct]) continue;
    out.push({
      id: newId(),
      subject: req.subject,
      grade: req.grade,
      units: unitsFor(req.subject, req.units),
      topic: req.sourceName || "מהחומרים שלי",
      subtopic: q.source || "כללי",
      difficulty: "תרגול",
      type: "multiple_choice",
      question: q.question,
      options: q.options.slice(0, 4),
      correctAnswer: q.options[q.correct],
      hints: ["חפשו את המשפט המתאים בחומר שממנו נוצרה השאלה.", `המקור: ${q.source || "החומר שבחרתם"}.`],
      fullSolution: q.explanation || `התשובה הנכונה: ${q.options[q.correct]}`,
      generated: true,
    });
  }
  return out.slice(0, req.count);
}

// ---------- flashcards ----------

type CardProgress = NonNullable<PracticeState["cards"]>;

/** A deck for one session: cards the student does not know yet come first, well-known cards last */
export function pickCards(list: Flashcard[], progress: CardProgress, count: number): Flashcard[] {
  const rank = (c: Flashcard) => (progress[c.id] ? progress[c.id].level + 1 : 0);
  // unseen and "did not remember" first, then "almost", then "knows it"
  const order = (c: Flashcard) => (rank(c) === 0 ? 1 : rank(c) === 1 ? 0 : rank(c));
  return shuffle(list)
    .sort((a, b) => order(a) - order(b))
    .slice(0, count);
}

/**
 * Spaced repetition inside one session. The queue holds the cards still to be shown;
 * after a rating the current card leaves the front, and comes back sooner the less it was remembered:
 * "did not remember" after 2 cards, "almost" after 5, "knows it" does not come back.
 */
export function requeue<T>(queue: T[], level: CardLevel): T[] {
  const [current, ...rest] = queue;
  if (current === undefined || level === 2) return rest;
  const gap = level === 0 ? 2 : 5;
  const at = Math.min(gap, rest.length);
  return [...rest.slice(0, at), current, ...rest.slice(at)];
}

export interface DeckStat {
  subject: ExerciseSubject;
  total: number;
  known: number;
  /** cards rated "did not remember" last time */
  weak: number;
}

export function deckStats(pool: Flashcard[], progress: CardProgress): DeckStat[] {
  const bySubject = new Map<ExerciseSubject, Flashcard[]>();
  for (const c of pool) bySubject.set(c.subject, [...(bySubject.get(c.subject) ?? []), c]);
  return [...bySubject.entries()].map(([subject, list]) => ({
    subject,
    total: list.length,
    known: list.filter((c) => progress[c.id]?.level === 2).length,
    weak: list.filter((c) => progress[c.id]?.level === 0).length,
  }));
}

const newCardId = () => `genfc-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function cardOf(item: Record<string, unknown>, req: GenerateRequest): Flashcard | null {
  const front = str(item.front);
  const back = str(item.back);
  if (!front || !back) return null;
  return {
    id: newCardId(),
    subject: req.subject,
    grade: req.grade,
    units: unitsFor(req.subject, req.units),
    topic: str(item.topic) || req.topic || req.sourceName || "כרטיסיות שנוצרו",
    subtopic: str(item.subtopic) || str(item.source) || "כללי",
    difficulty: DIFFICULTIES.includes(item.difficulty as Difficulty) ? (item.difficulty as Difficulty) : "תרגול",
    front,
    back,
    example: str(item.example),
    generated: true,
  };
}

/** Flashcards about a topic, written by the language model */
export async function generateCardsFromTopic(cfg: AiConfig, req: GenerateRequest): Promise<Flashcard[]> {
  const raw = await callLLM(
    cfg,
    `אתה כותב כרטיסיות לימוד לבגרות בישראל במקצוע ${req.subject}, לכיתה ${req.grade}${req.units ? `, ברמת ${req.units} יחידות לימוד` : ""}.
הנושא: ${req.topic}.

כתוב ${req.count} כרטיסיות שונות זו מזו על המושגים החשובים ביותר בנושא. ודא שכל עובדה נכונה.
החזר JSON בלבד, במבנה: {"cards": [ ... ]} כאשר כל כרטיסייה היא אובייקט עם השדות:
- "subtopic": תת-נושא
- "difficulty": אחד מ: "בסיסי", "תרגול", "רמת בגרות"
- "front": מושג או שאלה קצרה (עד 8 מילים)
- "back": הגדרה או הסבר ברור (עד 45 מילים)
- "example": דוגמה קונקרטית אחת (עד 30 מילים)

כללי כתיבה: ${req.subject === "אנגלית" ? "בצד הקדמי מילה או מושג באנגלית, בצד האחורי הסבר בעברית, והדוגמה משפט באנגלית. בלי Markdown." : writingRules(req.subject)}`,
  );
  const json = parseJsonLoose<unknown>(raw);
  const list = Array.isArray(json) ? json : ((json as { cards?: unknown })?.cards ?? []);
  if (!Array.isArray(list)) return [];
  return (list as Record<string, unknown>[])
    .filter((x) => x && typeof x === "object")
    .map((x) => cardOf(x, req))
    .filter((c): c is Flashcard => !!c)
    .slice(0, req.count);
}

/** Flashcards from a saved exam or from the student's files; with a model when one is connected, otherwise straight from the text */
export async function generateCardsFromSources(sources: StudySource[], req: GenerateRequest, cfg: AiConfig | null): Promise<{ cards: Flashcard[]; usedModel: boolean }> {
  let raw: GenCard[] = [];
  let usedModel = false;
  if (cfg) {
    try {
      raw = await aiFlashcards(sources, cfg);
      usedModel = true;
    } catch {
      raw = [];
    }
  }
  if (!raw.length) raw = localFlashcards(sources);
  const cards = raw
    .map((c) => cardOf({ front: c.front, back: c.back, source: c.source }, req))
    .filter((c): c is Flashcard => !!c)
    .slice(0, req.count);
  return { cards, usedModel };
}
