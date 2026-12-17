// The built-in exercise bank: one file per subject (text-heavy humanities only).

import { BIBLE_EXERCISES } from "./bible";
import { CIVICS_EXERCISES } from "./civics";
import { HEBREW_EXERCISES } from "./hebrew";
import { HISTORY_EXERCISES } from "./history";
import { LITERATURE_EXERCISES } from "./literature";
import type { Exercise, ExerciseSubject } from "./types";

export * from "./types";

export const EXERCISE_SUBJECTS: ExerciseSubject[] = ["היסטוריה", "אזרחות", "ספרות", "תנ״ך", "לשון"];

export const EXERCISES: Exercise[] = [...HISTORY_EXERCISES, ...CIVICS_EXERCISES, ...LITERATURE_EXERCISES, ...BIBLE_EXERCISES, ...HEBREW_EXERCISES];
