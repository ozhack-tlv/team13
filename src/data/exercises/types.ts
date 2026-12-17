// The shape of one practice exercise. Every subject file in this folder exports a list of these.

export type ExerciseSubject = "מתמטיקה" | "פיזיקה" | "כימיה" | "ביולוגיה" | "אנגלית" | "היסטוריה" | "אזרחות" | "ספרות" | "תנ״ך" | "לשון";
export type ExerciseGrade = "י'" | 'י"א' | 'י"ב';
export type ExerciseUnits = 3 | 4 | 5 | null;
export type Difficulty = "בסיסי" | "תרגול" | "רמת בגרות";
export type ExerciseType = "multiple_choice" | "open_guided";

export const DIFFICULTIES: Difficulty[] = ["בסיסי", "תרגול", "רמת בגרות"];
export const EXERCISE_GRADES: ExerciseGrade[] = ["י'", 'י"א', 'י"ב'];

/**
 * Text fields (question, options, hints, fullSolution, correctAnswer; front / back / example of a flashcard)
 * are plain text, with an empty line between paragraphs.
 * Formulas are LaTeX: $...$ inside a sentence, and $$...$$ alone in its own paragraph for a displayed formula.
 */
export interface Exercise {
  id: string;
  subject: ExerciseSubject;
  /** the grade in which the material is taught */
  grade: ExerciseGrade;
  /** study units: 3 / 4 / 5 in מתמטיקה and אנגלית, 5 in פיזיקה / כימיה / ביולוגיה, null in the humanities */
  units: ExerciseUnits;
  topic: string;
  subtopic: string;
  difficulty: Difficulty;
  type: ExerciseType;
  question: string;
  /** multiple_choice only: exactly 4 options */
  options?: string[];
  /**
   * multiple_choice: identical to one of the options.
   * open_guided: the short final answer (a number, an expression or one or two sentences).
   */
  correctAnswer: string;
  /** open_guided: other ways to write the same answer, accepted as correct */
  acceptedAnswers?: string[];
  /** two hints, the second one more revealing than the first */
  hints: [string, string];
  /** step-by-step solution and explanation */
  fullSolution: string;
  /** created for the student by a language model (not part of the built-in bank) */
  generated?: boolean;
}

/**
 * One study flashcard (a term, a concept or a rule). Lives next to the exercises, with the same
 * subject / grade / topic fields, so both are filtered for a student in the same way.
 */
export interface Flashcard {
  id: string;
  subject: ExerciseSubject;
  grade: ExerciseGrade;
  units: ExerciseUnits;
  topic: string;
  subtopic: string;
  difficulty: Difficulty;
  /** the prompt: a term, a concept or a short question */
  front: string;
  /** a clear explanation or definition, 1-3 sentences */
  back: string;
  /** a concrete example that shows the idea in use */
  example: string;
  /** created for the student by a language model or from their own material */
  generated?: boolean;
}
