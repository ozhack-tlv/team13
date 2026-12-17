// Study-aid generators for the studio: flashcards, quiz, slide deck.
// Local mode = keyword/definition extraction (no network). AI mode = user's LLM, grounded in the sources.

import { callLLM, normalize, parseJsonLoose, type AiConfig } from "./grader";

export interface StudySource {
  id: string;
  name: string;
  kind: "exam" | "file";
  text: string;
}

export interface GenCard {
  front: string;
  back: string;
  source: string;
}

export interface GenQuestion {
  type: "mcq" | "short";
  question: string;
  options?: string[];
  correct?: number;
  modelAnswer?: string;
  keywords?: string[];
  explanation: string;
  source: string;
}

export interface GenSlide {
  title: string;
  bullets: string[];
  kind?: "title" | "content" | "definitions" | "question" | "summary";
}

export interface GenResult<T> {
  items: T[];
  engine: "local" | "ai";
  createdAt: number;
  sourceNames: string[];
  title?: string;
}

// ---------- text analysis ----------

const STOP = new Set(
  (
    "של את על עם אל גם כי אם או אך אבל לא כן זה זו זאת אלה אלו הוא היא הם הן אני אתה את אנחנו אתם יש אין היה היתה היו יהיה תהיה " +
    "כל כך כמו בין לפי אחר אחרי לפני תחת מול עד מן מה מי איך למה כאשר כש אשר שבו שבה שם פה כאן עוד רק מאוד יותר פחות כדי בגלל " +
    "לכן כלומר כגון וכו׳ וכו אף אחד אחת שני שתי שלושה הרבה מעט כמה כבר עכשיו אז גם ועל ואת ולא וגם בו בה בהם להם לו לה לי לך שלו שלה שלהם " +
    "the and of to in is for on with that this are be as by an"
  ).split(" "),
);

// exam scaffolding lines that are not study content
const STRUCTURAL = /^(שאלה\s*\d|מחוון|תשובה לדוגמה|קטע מקור|ענה על|ענו על)|נק׳|נקודות\)|^[―\-_=]{3,}/;
// a "term" must look like a concept, not an instruction or a sentence fragment
const BAD_TERM = /[\d()"״“”,?!]|^(הצג|הסבר|ציין|נמק|השווה|בקטע|לפי|על פי|כאשר|אם|כי|אך|גם|לכן|בנוסף|שאלה|מחוון|תשובה)(?=\s|$)|(?:^|\s)(הצג|הסבר|ציין|נמק)(?=\s|$)/;

const GENERIC = new Set(
  "המשמעות משמעות הדבר הסיבה הקטע התשובה העיקרון המטרה הבעיה הפתרון התוצאה הרעיון הטענה הדובר הכותב הנושא המסקנה ההבדל הדוגמה".split(" "),
);

export function sentences(text: string): string[] {
  const parts = text
    .replace(/\r/g, "")
    .split(/(?<=[.!?׃])\s+|\n+/)
    .map((s) => s.replace(/^[•\-–*\d.)\s]+/, "").trim())
    .filter((s) => s.length >= 25 && s.length <= 320 && /[א-ת]/.test(s) && !STRUCTURAL.test(s));
  return Array.from(new Set(parts));
}

const words = (s: string) => normalize(s).split(" ").filter((w) => w.length >= 2);
const content = (s: string) => words(s).filter((w) => w.length >= 3 && !STOP.has(w));

interface Analysis {
  sents: { text: string; source: string }[];
  defs: { term: string; def: string; source: string; sentence: string }[];
  phrases: { phrase: string; score: number }[];
  freq: Map<string, number>;
}

const DEF_RES = [
  /^(.{2,45}?)\s+(?:הוא|היא|הם|הן|זהו|זוהי|פירושו|פירושה|משמעו|משמעותו|מוגדר(?:ת)?\s+כ|נקרא(?:ת)?)\s+(.{12,})$/,
  /^(.{2,45}?)\s*[:–—]\s+(.{12,})$/,
  /^(.{2,45}?)\s+-\s+(.{12,})$/,
];

export function analyze(sources: StudySource[]): Analysis {
  const sents = sources.flatMap((s) => sentences(s.text).map((text) => ({ text, source: s.name })));
  const freq = new Map<string, number>();
  const bigrams = new Map<string, number>();
  for (const { text } of sents) {
    const ws = content(text);
    ws.forEach((w) => freq.set(w, (freq.get(w) ?? 0) + 1));
    for (let i = 0; i + 1 < ws.length; i++) {
      const b = `${ws[i]} ${ws[i + 1]}`;
      bigrams.set(b, (bigrams.get(b) ?? 0) + 1);
    }
  }
  const defs: Analysis["defs"] = [];
  const seenTerms = new Set<string>();
  for (const { text, source } of sents) {
    for (const re of DEF_RES) {
      const m = text.match(re);
      if (!m) continue;
      const term = m[1].replace(/^["'״]+|["'״]+$/g, "").trim();
      const tw = term.split(/\s+/).length;
      const key = normalize(term);
      if (tw > 4 || term.length < 2 || BAD_TERM.test(term) || GENERIC.has(key) || seenTerms.has(key) || STOP.has(key)) continue;
      seenTerms.add(key);
      defs.push({ term, def: m[2].trim().replace(/[.;,]+$/, ""), source, sentence: text });
      break;
    }
  }
  const phrases: Analysis["phrases"] = [];
  for (const [b, n] of bigrams) if (n >= 2) phrases.push({ phrase: b, score: n * 2.2 });
  for (const [w, n] of freq) if (n >= 2 && w.length >= 4) phrases.push({ phrase: w, score: n });
  phrases.sort((a, b) => b.score - a.score);
  // drop single words already inside a chosen bigram
  const chosen: Analysis["phrases"] = [];
  for (const p of phrases) {
    if (chosen.some((c) => c.phrase.includes(p.phrase) || p.phrase.includes(c.phrase))) continue;
    chosen.push(p);
    if (chosen.length >= 14) break;
  }
  return { sents, defs, phrases: chosen, freq };
}

/** Restore the original spelling of a normalized phrase from the text */
function display(phrase: string, sents: { text: string }[]): string {
  const parts = phrase.split(" ");
  for (const { text } of sents) {
    const raw = text.split(/\s+/);
    const norm = raw.map((w) => normalize(w));
    for (let i = 0; i + parts.length <= norm.length; i++) {
      if (parts.every((p, j) => norm[i + j] === p)) return raw.slice(i, i + parts.length).join(" ").replace(/[.,;:!?()"״]+/g, "");
    }
  }
  return phrase;
}

function bestSentence(phrase: string, a: Analysis, exclude = new Set<string>()) {
  const scored = a.sents
    .filter((s) => normalize(s.text).includes(phrase) && !exclude.has(s.text))
    .map((s) => ({ s, score: content(s.text).reduce((t, w) => t + (a.freq.get(w) ?? 0), 0) / Math.sqrt(s.text.length) }))
    .sort((x, y) => y.score - x.score);
  return scored[0]?.s;
}

const shorten = (s: string, n = 140) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(" ", n) > 40 ? s.lastIndexOf(" ", n) : n)}…`);
const shuffle = <T,>(arr: T[]) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function minWordsOk(sources: StudySource[]) {
  return sources.reduce((t, s) => t + words(s.text).length, 0) >= 60;
}

// ---------- local generators ----------

export function localFlashcards(sources: StudySource[]): GenCard[] {
  const a = analyze(sources);
  const cards: GenCard[] = a.defs.slice(0, 12).map((d) => ({ front: d.term, back: shorten(d.def, 220), source: d.source }));
  const used = new Set(cards.map((c) => normalize(c.front)));
  const usedSents = new Set(a.defs.map((d) => d.sentence));
  for (const p of a.phrases) {
    if (cards.length >= 12) break;
    if ([...used].some((u) => u.includes(p.phrase) || p.phrase.includes(u))) continue;
    const s = bestSentence(p.phrase, a, usedSents);
    if (!s) continue;
    usedSents.add(s.text);
    used.add(p.phrase);
    cards.push({ front: display(p.phrase, a.sents), back: shorten(s.text, 220), source: s.source });
  }
  return cards;
}

export function localQuiz(sources: StudySource[]): GenQuestion[] {
  const a = analyze(sources);
  const qs: GenQuestion[] = [];
  const defs = shuffle(a.defs);
  // multiple choice from definitions
  for (const d of defs) {
    if (qs.length >= 4 || a.defs.length < 4) break;
    const wrong = shuffle(a.defs.filter((x) => x !== d)).slice(0, 3).map((x) => shorten(x.def, 110));
    const options = shuffle([shorten(d.def, 110), ...wrong]);
    qs.push({
      type: "mcq",
      question: `מהי ההגדרה הנכונה של "${d.term}"?`,
      options,
      correct: options.indexOf(shorten(d.def, 110)),
      explanation: d.sentence,
      source: d.source,
    });
  }
  // cloze multiple choice from key phrases
  const terms = a.phrases.map((p) => ({ p: p.phrase, shown: display(p.phrase, a.sents) }));
  const usedSents = new Set<string>();
  for (const t of terms) {
    if (qs.length >= 5 || terms.length < 4) break;
    const s = bestSentence(t.p, a, usedSents);
    if (!s) continue;
    usedSents.add(s.text);
    const blanked = s.text.replace(new RegExp(t.shown.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), "_____");
    if (blanked === s.text) continue;
    const others = shuffle(terms.filter((x) => x.p !== t.p && !x.p.includes(t.p) && !t.p.includes(x.p))).slice(0, 3).map((x) => x.shown);
    if (others.length < 3) continue;
    const options = shuffle([t.shown, ...others]);
    qs.push({ type: "mcq", question: `השלימו את המשפט: ${shorten(blanked, 200)}`, options, correct: options.indexOf(t.shown), explanation: s.text, source: s.source });
  }
  // Bagrut-style short answers
  const shortPool = [...a.defs.map((d) => ({ term: d.term, model: d.sentence, source: d.source })), ...terms.map((t) => {
    const s = bestSentence(t.p, a, usedSents);
    return s ? { term: t.shown, model: s.text, source: s.source } : null;
  }).filter((x) => x != null)];
  const verbs = ["הצג את המושג", "הסבר את", "על פי המקור, הסבר מהו"];
  for (const item of shortPool) {
    if (qs.filter((q) => q.type === "short").length >= 3 || qs.length >= 8) break;
    if (qs.some((q) => q.question.includes(item.term))) continue;
    const kws = Array.from(new Set(content(item.model).filter((w) => !normalize(item.term).includes(w)))).sort((x, y) => (a.freq.get(y) ?? 0) - (a.freq.get(x) ?? 0)).slice(0, 4);
    qs.push({
      type: "short",
      question: `${verbs[qs.length % verbs.length]} "${item.term}".`,
      modelAnswer: item.model,
      keywords: kws,
      explanation: `תשובה טובה תכלול: ${kws.join(", ")}.`,
      source: item.source,
    });
  }
  return qs.slice(0, 8);
}

export function localSlides(sources: StudySource[]): GenSlide[] {
  const a = analyze(sources);
  // topics: the most-mentioned defined concepts first, then frequent phrases
  const all = normalize(sources.map((s) => s.text).join(" "));
  const count = (p: string) => all.split(p).length - 1;
  const defTopics = a.defs
    .map((d) => ({ p: normalize(d.term), shown: d.term }))
    .filter((t) => t.p.length >= 3)
    .sort((x, y) => count(y.p) - count(x.p));
  const top: { p: string; shown: string }[] = [];
  for (const t of [...defTopics, ...a.phrases.map((p) => ({ p: p.phrase, shown: display(p.phrase, a.sents) }))]) {
    if (top.some((x) => x.p.includes(t.p) || t.p.includes(x.p))) continue;
    top.push(t);
    if (top.length >= 6) break;
  }
  const topic = top[0]?.shown ?? sources[0]?.name ?? "חומר הלימוד";
  const slides: GenSlide[] = [
    { kind: "title", title: `מצגת למידה: ${topic}`, bullets: [`מבוסס על ${sources.length} מקורות`, ...sources.slice(0, 4).map((s) => s.name)] },
    { kind: "content", title: "נושאים מרכזיים", bullets: top.slice(0, 5).map((t) => t.shown) },
  ];
  const usedSents = new Set<string>();
  for (const t of top.slice(0, 3)) {
    const bullets: string[] = [];
    for (let i = 0; i < 3; i++) {
      const s = bestSentence(t.p, a, usedSents);
      if (!s) break;
      usedSents.add(s.text);
      const b = shorten(s.text, 130);
      if (!bullets.includes(b)) bullets.push(b);
    }
    if (bullets.length) slides.push({ kind: "content", title: t.shown, bullets });
  }
  if (a.defs.length) slides.push({ kind: "definitions", title: "הגדרות מפתח לבגרות", bullets: a.defs.slice(0, 4).map((d) => `${d.term} – ${shorten(d.def, 100)}`) });
  const qTerm = a.defs[0]?.term ?? top[0]?.shown ?? topic;
  slides.push({
    kind: "question",
    title: "שאלת בגרות לדוגמה",
    bullets: [
      `ציין את המושג "${qTerm}", הצג אותו והסבר כיצד הוא בא לידי ביטוי בחומר שלמדתם.`,
      "1. ציין – כתבו את שם המושג במפורש",
      "2. הצג – הגדירו את המושג במלואו",
      "3. הסבר – קשרו לדוגמה או לציטוט מהמקור",
    ],
  });
  const takeaways = [...a.sents]
    .filter((s) => !usedSents.has(s.text))
    .map((s) => ({ s, score: content(s.text).reduce((t, w) => t + (a.freq.get(w) ?? 0), 0) / Math.sqrt(s.text.length) }))
    .sort((x, y) => y.score - x.score)
    .slice(0, 3)
    .map((x) => shorten(x.s.text, 120));
  slides.push({ kind: "summary", title: "סיכום – מה חייבים לזכור", bullets: takeaways.length ? takeaways : top.map((t) => t.shown).slice(0, 3) });
  return slides.slice(0, 8);
}

// ---------- AI generators ----------

function sourceBlock(sources: StudySource[], budget = 14000) {
  const per = Math.max(1500, Math.floor(budget / Math.max(1, sources.length)));
  return sources.map((s) => `[מקור: ${s.name}]\n${s.text.slice(0, per)}`).join("\n\n");
}

const GROUND = "השתמש אך ורק במידע מהמקורות שלהלן. אל תוסיף ידע חיצוני. כתוב בעברית. ציין לכל פריט את שם המקור המדויק שממנו נלקח.";

export async function aiFlashcards(sources: StudySource[], cfg: AiConfig): Promise<GenCard[]> {
  const raw = await callLLM(cfg, `${GROUND}\n\nצור 10 כרטיסיות זיכרון לבגרות. בצד הקדמי מושג או שאלה קצרה, בצד האחורי הסבר מבוסס מקור (עד 40 מילים).\nהחזר JSON: {"cards":[{"front":"","back":"","source":""}]}\n\n${sourceBlock(sources)}`);
  const json = parseJsonLoose<{ cards: GenCard[] }>(raw);
  const cards = (json.cards ?? []).filter((c) => c.front && c.back).slice(0, 12);
  if (cards.length < 3) throw new Error("too few cards");
  return cards.map((c) => ({ ...c, source: c.source || sources[0].name }));
}

export async function aiQuiz(sources: StudySource[], cfg: AiConfig): Promise<GenQuestion[]> {
  const raw = await callLLM(
    cfg,
    `${GROUND}\n\nצור בוחן תרגול של 6 שאלות: 4 שאלות אמריקאיות (4 אפשרויות, אחת נכונה) ו-2 שאלות פתוחות קצרות בסגנון בגרות (ציין / הצג / הסבר).\nהחזר JSON: {"questions":[{"type":"mcq","question":"","options":["","","",""],"correct":0,"explanation":"","source":""},{"type":"short","question":"","modelAnswer":"","keywords":["",""],"explanation":"","source":""}]}\n\n${sourceBlock(sources)}`,
  );
  const json = parseJsonLoose<{ questions: GenQuestion[] }>(raw);
  const qs = (json.questions ?? []).filter(
    (q) => q.question && ((q.type === "mcq" && q.options?.length === 4 && typeof q.correct === "number" && q.correct >= 0 && q.correct < 4) || (q.type === "short" && q.modelAnswer)),
  );
  if (qs.length < 3) throw new Error("too few questions");
  return qs.slice(0, 8).map((q) => ({ ...q, source: q.source || sources[0].name, keywords: q.keywords ?? content(q.modelAnswer ?? "").slice(0, 4) }));
}

export async function aiSlides(sources: StudySource[], cfg: AiConfig): Promise<GenSlide[]> {
  const raw = await callLLM(
    cfg,
    `${GROUND}\n\nצור מצגת למידה של 7 שקפים שמסכמת את החומר: שקף פתיחה, 3–4 שקפי תוכן עם 3–4 נקודות קצרות, שקף "הגדרות מפתח לבגרות", שקף "שאלת בגרות לדוגמה" ושקף סיכום.\nהחזר JSON: {"slides":[{"title":"","bullets":["",""],"kind":"title|content|definitions|question|summary"}]}\n\n${sourceBlock(sources)}`,
  );
  const json = parseJsonLoose<{ slides: GenSlide[] }>(raw);
  const slides = (json.slides ?? []).filter((s) => s.title && Array.isArray(s.bullets)).slice(0, 8);
  if (slides.length < 4) throw new Error("too few slides");
  return slides;
}

/** Grade a short answer by keyword coverage (0–100) */
export function gradeShort(answer: string, q: GenQuestion): number {
  const kws = q.keywords?.length ? q.keywords : content(q.modelAnswer ?? "").slice(0, 4);
  if (!answer.trim()) return 0;
  const n = normalize(answer);
  const hit = kws.filter((k) => n.includes(normalize(k).slice(0, Math.max(3, normalize(k).length - 1)))).length;
  const lengthBonus = Math.min(1, words(answer).length / 15);
  return Math.round(Math.min(1, (hit / Math.max(1, kws.length)) * 0.8 + lengthBonus * 0.2) * 100);
}
