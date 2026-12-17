// The built-in exercise bank: one file per subject .

import { MATH_EXERCISES } from "./math";
import { ENGLISH_EXERCISES } from "./english";
import { PHYSICS_EXERCISES } from "./physics";
import { CHEMISTRY_EXERCISES } from "./chemistry";
import { BIOLOGY_EXERCISES } from "./biology";
import { HISTORY_EXERCISES } from "./history";
import { CIVICS_EXERCISES } from "./civics";
import { LITERATURE_EXERCISES } from "./literature";
import { BIBLE_EXERCISES } from "./bible";
import { HEBREW_EXERCISES } from "./hebrew";
import type { Exercise, ExerciseSubject } from "./types";

export * from "./types";

export const EXERCISE_SUBJECTS: ExerciseSubject[] = ["מתמטיקה", "אנגלית", "פיזיקה", "כימיה", "ביולוגיה", "היסטוריה", "אזרחות", "ספרות", "תנ״ך", "לשון"];

/** subjects that are studied at 3, 4 or 5 units, so the student chooses a level */
export const SUBJECTS_WITH_UNITS: ExerciseSubject[] = ["מתמטיקה", "אנגלית"];

/** subjects with a formula sheet inside a practice session */
export const SUBJECTS_WITH_FORMULAS: ExerciseSubject[] = ["מתמטיקה", "פיזיקה"];

export const EXERCISES: Exercise[] = [...MATH_EXERCISES, ...ENGLISH_EXERCISES, ...PHYSICS_EXERCISES, ...CHEMISTRY_EXERCISES, ...BIOLOGY_EXERCISES, ...HISTORY_EXERCISES, ...CIVICS_EXERCISES, ...LITERATURE_EXERCISES, ...BIBLE_EXERCISES, ...HEBREW_EXERCISES];
