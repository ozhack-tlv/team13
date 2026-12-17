// The shape of one practice exercise. Every subject file in this folder exports a list of these.

// the text-heavy (רבי-מלל) Bagrut subjects
export type ExerciseSubject = "היסטוריה" | "אזרחות" | "ספרות" | "תנ״ך" | "לשון";
export type ExerciseGrade = "י'" | 'י"א' | 'י"ב';
export type ExerciseUnits = 3 | 4 | 5 | null;
export type Difficulty = "בסיסי" | "תרגול" | "רמת בגרות";
export type ExerciseType = "multiple_choice" | "open_guided";

export const DIFFICULTIES: Difficulty[] = ["בסיסי", "תרגול", "רמת בגרות"];
export const EXERCISE_GRADES: ExerciseGrade[] = ["י'", 'י"א', 'י"ב'];

/**
 * Text fields (question, options, hints, fullSolution, correctAnswer) are plain text,
 * with an empty line between paragraphs.
 */
export interface Exercise {
  id: string;
  subject: ExerciseSubject;
  /** the grade in which the material is taught */
  grade: ExerciseGrade;
  /** study units; always null in the text-heavy subjects */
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
