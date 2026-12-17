// The built-in flashcard decks: one file per subject.

import { MATH_CARDS } from "./math";
import { ENGLISH_CARDS } from "./english";
import { PHYSICS_CARDS } from "./physics";
import { CHEMISTRY_CARDS } from "./chemistry";
import { BIOLOGY_CARDS } from "./biology";
import { HISTORY_CARDS } from "./history";
import { CIVICS_CARDS } from "./civics";
import { LITERATURE_CARDS } from "./literature";
import { BIBLE_CARDS } from "./bible";
import { HEBREW_CARDS } from "./hebrew";
import type { Flashcard } from "../types";

export const FLASHCARDS: Flashcard[] = [...MATH_CARDS, ...ENGLISH_CARDS, ...PHYSICS_CARDS, ...CHEMISTRY_CARDS, ...BIOLOGY_CARDS, ...HISTORY_CARDS, ...CIVICS_CARDS, ...LITERATURE_CARDS, ...BIBLE_CARDS, ...HEBREW_CARDS];
