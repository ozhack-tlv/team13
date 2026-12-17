// The built-in flashcard decks: one file per subject.

import { BIBLE_CARDS } from "./bible";
import { CIVICS_CARDS } from "./civics";
import { HEBREW_CARDS } from "./hebrew";
import { HISTORY_CARDS } from "./history";
import { LITERATURE_CARDS } from "./literature";
import type { Flashcard } from "../types";

export const FLASHCARDS: Flashcard[] = [...BIBLE_CARDS, ...CIVICS_CARDS, ...HEBREW_CARDS, ...HISTORY_CARDS, ...LITERATURE_CARDS];
