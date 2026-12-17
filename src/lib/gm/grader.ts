// Rubric grading for gmaster.
// 1) gradeLocal: a client-side "makhvan" analyzer (no setup needed).
// 2) gradeWithAI: optional live LLM grading with the user's own API key.

import { SKILLS, type Question, type SkillId } from "@/data/gmasterData";

export type StepStatus = "ok" | "partial" | "miss";

export interface StepResult {
  label: string;
  title: string;
  earned: number;
  max: number;
  status: StepStatus;
  feedback: string;
  found: string[];
  missing: string[];
}

export interface GradeResult {
  score: number;
  steps: StepResult[];
  skills: Partial<Record<SkillId, number>>;
  summary: string;
  engine: "local" | "ai";
  gradedAt: number;
}

export interface AnswerInput {
  mode: "guided" | "free";
  parts: [string, string, string];
  free: string;
}

export function answerText(a: AnswerInput): string {
  return a.mode === "free" ? a.free : a.parts.filter(Boolean).join("\n\n");
}

// ---------- Hebrew text helpers ----------

const NIQQUD = /[֑-ׇ]/g;
const PREFIXES = ["וכש", "ומה", "וב", "וה", "ול", "ומ", "וש", "וכ", "שה", "מה", "לה", "בה", "כש", "ו", "ה", "ב", "ל", "מ", "ש", "כ"];

export function normalize(s: string): string {
  return s
    .replace(NIQQUD, "")
    .replace(/[״"“”„']/g, "")
    .replace(/[׳`]/g, "")
    .replace(/[^א-תa-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function words(s: string): string[] {
  return normalize(s).split(" ").filter(Boolean);
}

function stripPrefix(w: string): string[] {
  const out = [w];
  for (const p of PREFIXES) if (w.startsWith(p) && w.length - p.length >= 2) out.push(w.slice(p.length));
  return out;
}

/** Does the text contain the phrase (allowing Hebrew prefixes on the first word)? */
function containsPhrase(textWords: string[], phrase: string): boolean {
  const pw = words(phrase);
  if (!pw.length) return false;
  for (let i = 0; i <= textWords.length - pw.length; i++) {
    let ok = true;
    for (let j = 0; j < pw.length; j++) {
      const cands = j === 0 ? stripPrefix(textWords[i + j]) : [textWords[i + j]];
      // allow small suffix variations (plural/possessive) for words of 3+ letters
      const target = pw[j];
      const hit = cands.some(
        (c) => c === target || (target.length >= 3 && c.startsWith(target) && c.length - target.length <= 3),
      );
      if (!hit) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

function matchKeyword(textWords: string[], kw: string): string | null {
  for (const alt of kw.split("|")) if (containsPhrase(textWords, alt)) return alt.trim();
  return null;
}

const CONNECTORS = [
  "משום ש", "מכיוון ש", "לכן", "כלומר", "מכאן", "בשל", "הדבר מבטא", "בא לידי ביטוי", "דבר המבטא", "כיוון ש",
  "לפיכך", "כך ש", "על כן", "מאחר ש", "הדבר מראה", "משמע",
];
const COMPARE = ["לעומת", "בניגוד", "ואילו", "בדומה", "ההבדל", "השוני", "לעומתם", "לעומתו", "מנגד"];

function countAny(text: string, list: string[]): number {
  const n = " " + normalize(text) + " ";
  return list.filter((c) => n.includes(" " + normalize(c))).length;
}

/** Quotes: text in quotation marks, or 4+ consecutive words copied from the source */
function quoteEvidence(answer: string, source?: string): { quoted: boolean; overlap: string | null } {
  const hasMarks = /["“”״][^"“”״]{6,}["“”״]/.test(answer);
  if (!source) return { quoted: hasMarks, overlap: null };
  const aw = words(answer);
  const sw = new Set<string>();
  const srcW = words(source);
  for (let i = 0; i + 3 < srcW.length; i++) sw.add(srcW.slice(i, i + 4).join(" "));
  for (let i = 0; i + 3 < aw.length; i++) {
    const g = aw.slice(i, i + 4).join(" ");
    if (sw.has(g)) return { quoted: true, overlap: g };
  }
  // 3-word overlap counts if quote marks are used
  if (hasMarks) return { quoted: true, overlap: null };
  return { quoted: false, overlap: null };
}

// ---------- Local analyzer ----------

export function gradeLocal(q: Question, a: AnswerInput, highlights: string[] = []): GradeResult {
  const full = answerText(a);
  const fullWords = words(full);
  const steps: StepResult[] = [];
  const skillAcc: Partial<Record<SkillId, { e: number; m: number }>> = {};
  const add = (s: SkillId, e: number, m: number) => {
    const cur = skillAcc[s] ?? { e: 0, m: 0 };
    skillAcc[s] = { e: cur.e + e, m: cur.m + m };
  };

  q.rubric.forEach((step, i) => {
    const own = a.mode === "guided" ? a.parts[i] ?? "" : full;
    const ownWords = words(own);
    const found: string[] = [];
    const missing: string[] = [];
    let foundElsewhere = 0;
    for (const kw of step.keywords) {
      const hit = matchKeyword(ownWords, kw);
      if (hit) found.push(hit);
      else {
        missing.push(kw.split("|")[0]);
        if (a.mode === "guided" && matchKeyword(fullWords, kw)) foundElsewhere++;
      }
    }
    const kwRatio = step.keywords.length
      ? (found.length + foundElsewhere * 0.5) / step.keywords.length
      : 1;

    // depth: enough words + explanation connectors
    const wc = ownWords.length;
    const target = step.label === "ציין" ? 3 : 18;
    const depth = Math.min(1, wc / target);
    const connectors = countAny(own, CONNECTORS);

    let ratio: number;
    let quoteNote = "";
    if (step.label === "ציין") {
      ratio = Math.min(1, kwRatio * 1.15) * (wc > 0 ? 1 : 0);
    } else {
      ratio = kwRatio * 0.65 + depth * 0.2 + Math.min(1, connectors / 2) * 0.15;
    }
    if (step.needsQuote) {
      const ev = quoteEvidence(own, q.source);
      const usedHighlight = highlights.some((h) => h.length > 5 && normalize(own).includes(normalize(h)));
      if (ev.quoted || usedHighlight) {
        ratio = Math.min(1, ratio + 0.15);
      } else {
        ratio *= 0.6;
        quoteNote = " לא נמצא ציטוט מהקטע – צטטו במירכאות את המשפט שמבסס את טענתכם.";
      }
    }
    if (step.skill === "analysis" && countAny(own, COMPARE) === 0 && /השוו|שונה|הבדל/.test(q.prompt)) {
      ratio *= 0.8;
      quoteNote += " חסרה מילת השוואה (\"לעומת\", \"ואילו\").";
    }
    ratio = Math.max(0, Math.min(1, ratio));
    if (wc === 0) ratio = 0;

    const earned = Math.round(step.points * ratio * 2) / 2;
    const status: StepStatus = ratio >= 0.85 ? "ok" : ratio >= 0.35 ? "partial" : "miss";
    let feedback: string;
    if (wc === 0) feedback = `לא נכתבה תשובה לשלב "${step.label}".`;
    else if (status === "ok") feedback = `מצוין – ${step.title}: מלא${found.length ? ` (${found.slice(0, 3).join(", ")})` : ""}.`;
    else if (status === "partial")
      feedback = `${step.title}: חלקי. חסרים: ${missing.slice(0, 3).join(", ") || "הרחבה והסבר"}.`;
    else feedback = `${step.title}: חסר. הבוחן מחפש: ${missing.slice(0, 3).join(", ")}.`;
    if (status !== "ok" && step.label !== "ציין" && depth < 0.6 && wc > 0) feedback += " התשובה קצרה מדי – פרטו יותר.";
    feedback += quoteNote;

    steps.push({ label: step.label, title: step.title, earned, max: step.points, status, feedback, found, missing });
    add(step.skill, earned, step.points);
  });

  // structure skill: guided boxes used + connectors + overall length
  const filled = a.mode === "guided" ? a.parts.filter((p) => words(p).length > 2).length / 3 : 0.7;
  const conn = Math.min(1, countAny(full, CONNECTORS) / 3);
  const len = Math.min(1, fullWords.length / 70);
  const structure = Math.round((filled * 0.4 + conn * 0.3 + len * 0.3) * 100);

  const total = steps.reduce((s, x) => s + x.max, 0);
  const earned = steps.reduce((s, x) => s + x.earned, 0);
  const score = total ? Math.round((earned / total) * 100) : 0;

  const skills: Partial<Record<SkillId, number>> = { structure };
  for (const [k, v] of Object.entries(skillAcc)) if (v && v.m) skills[k as SkillId] = Math.round((v.e / v.m) * 100);

  return { score, steps, skills, summary: summaryFor(score, steps), engine: "local", gradedAt: Date.now() };
}

function summaryFor(score: number, steps: StepResult[]): string {
  const weakest = [...steps].sort((a, b) => a.earned / a.max - b.earned / b.max)[0];
  if (score >= 90) return "תשובה ברמת בגרות מלאה. המשיכו כך!";
  if (score >= 70) return `תשובה טובה. כדי להגיע ל-100 חזקו את שלב "${weakest.label}".`;
  if (score >= 45) return `יש בסיס, אבל הולכות לאיבוד נקודות בשלב "${weakest.label}". עברו על המחוון והתשובה לדוגמה.`;
  return "התשובה רחוקה מהמחוון. התחילו מזיהוי המושג, ואז הציגו אותו במלואו.";
}

// ---------- Optional AI grading ----------

export type AiProvider = "openai" | "gemini";
export interface AiConfig {
  provider: AiProvider;
  key: string;
  model: string;
}
export const DEFAULT_MODELS: Record<AiProvider, string> = { openai: "gpt-4o-mini", gemini: "gemini-2.5-flash" };

function buildPrompt(q: Question, a: AnswerInput): string {
  const rubric = q.rubric
    .map(
      (s, i) =>
        `${i + 1}. ${s.label} – ${s.title} (${s.points} נק׳). מושגים נדרשים: ${s.keywords.map((k) => k.split("|").join(" / ")).join(", ")}${s.needsQuote ? ". חובה ציטוט מהקטע" : ""}`,
    )
    .join("\n");
  return `אתה בודק בחינות בגרות מנוסה ב${q.subject}. בדוק את תשובת התלמיד אך ורק לפי המחוון.

${q.source ? `קטע המקור:\n${q.source}\n\n` : ""}השאלה (${q.points} נק׳):\n${q.prompt}

המחוון:\n${rubric}

תשובה לדוגמה:\n${q.modelAnswer}

תשובת התלמיד:\n${answerText(a) || "(ריק)"}

החזר JSON בלבד במבנה:
{"steps":[{"earned":<מספר בין 0 לניקוד השלב>,"feedback":"<משוב קצר בעברית, מה חסר>"}],"summary":"<משפט סיכום בעברית>"}
יש להחזיר בדיוק ${q.rubric.length} פריטים ב-steps, לפי סדר המחוון.`;
}

/** Send a prompt to the user's LLM and return the raw JSON text */
/** Short human message pulled out of the API's error JSON (OpenAI / Gemini shapes) or the raw body */
async function describeHttpFailure(res: Response, provider: AiProvider): Promise<string> {
  const name = provider === "openai" ? "OpenAI" : "Gemini";
  if (res.status === 503) return `${name} 503: השרת עמוס כרגע. נסו שוב בעוד רגע, או החליפו למודל אחר (למשל gemini-2.5-flash-lite).`;
  if (res.status === 429) return `${name} 429: חרגתם ממכסת השימוש של המפתח. המתינו דקה ונסו שוב.`;
  const text = await res.text().catch(() => "");
  try {
    const parsed = JSON.parse(text) as { error?: { message?: string; status?: string } };
    const msg = parsed.error?.message || parsed.error?.status;
    if (msg) return `${name} ${res.status}: ${msg}`;
  } catch {
    /* fall through to the raw body */
  }
  return `${name} ${res.status}${text ? `: ${text.slice(0, 180)}` : ""}`;
}

/** Fetch with up to three short retries when the server replies 503 (overloaded) or 429 (rate limited) */
async function fetchWithBackoff(url: string, init: RequestInit): Promise<Response> {
  const delays = [600, 1500, 3500];
  let res = await fetch(url, init);
  for (const ms of delays) {
    if (res.status !== 503 && res.status !== 429) return res;
    await new Promise((r) => setTimeout(r, ms));
    res = await fetch(url, init);
  }
  return res;
}

export async function callLLM(cfg: AiConfig, prompt: string): Promise<string> {
  if (cfg.provider === "openai") {
    const res = await fetchWithBackoff("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify({
        model: cfg.model || DEFAULT_MODELS.openai,
        response_format: { type: "json_object" },
        temperature: 0.2,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(await describeHttpFailure(res, "openai"));
    const data = await res.json();
    const out = data.choices?.[0]?.message?.content ?? "";
    if (!out) throw new Error("OpenAI: המודל החזיר תשובה ריקה");
    return out;
  }
  const model = cfg.model || DEFAULT_MODELS.gemini;
  // the key goes in the URL, not an "x-goog-api-key" header, so the browser does not send a CORS
  // preflight OPTIONS request (Google rejects those for the Generative Language API).
  const res = await fetchWithBackoff(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
          // Gemini 2.5 models "think" before answering by default, which spends the whole
          // output budget on invisible thinking tokens and leaves the parsable JSON empty
          // on short requests. For structured JSON we want the answer straight away.
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    },
  );
  if (!res.ok) throw new Error(await describeHttpFailure(res, "gemini"));
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  if (data.promptFeedback?.blockReason) throw new Error(`Gemini חסם את הבקשה (${data.promptFeedback.blockReason})`);
  const first = data.candidates?.[0];
  const text = first?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error(`Gemini: המודל החזיר תשובה ריקה${first?.finishReason ? ` (${first.finishReason})` : ""}`);
  return text;
}

export function parseJsonLoose<T>(raw: string): T {
  return JSON.parse(raw.replace(/^\s*```(json)?/, "").replace(/```\s*$/, "").trim()) as T;
}

export async function gradeWithAI(q: Question, a: AnswerInput, cfg: AiConfig): Promise<GradeResult> {
  const raw = await callLLM(cfg, buildPrompt(q, a));
  const json = parseJsonLoose<{ steps: { earned: number; feedback: string }[]; summary?: string }>(raw);
  const local = gradeLocal(q, a);
  const steps: StepResult[] = q.rubric.map((s, i) => {
    const r = json.steps?.[i];
    const earned = Math.max(0, Math.min(s.points, Number(r?.earned) || 0));
    const ratio = earned / s.points;
    return {
      label: s.label,
      title: s.title,
      earned,
      max: s.points,
      status: ratio >= 0.85 ? "ok" : ratio >= 0.35 ? "partial" : "miss",
      feedback: r?.feedback || local.steps[i].feedback,
      found: local.steps[i].found,
      missing: local.steps[i].missing,
    };
  });
  const total = steps.reduce((s, x) => s + x.max, 0);
  const score = Math.round((steps.reduce((s, x) => s + x.earned, 0) / total) * 100);
  const skills: Partial<Record<SkillId, number>> = { structure: local.skills.structure };
  const acc: Partial<Record<SkillId, { e: number; m: number }>> = {};
  q.rubric.forEach((s, i) => {
    const c = acc[s.skill] ?? { e: 0, m: 0 };
    acc[s.skill] = { e: c.e + steps[i].earned, m: c.m + s.points };
  });
  for (const [k, v] of Object.entries(acc)) if (v) skills[k as SkillId] = Math.round((v.e / v.m) * 100);
  return { score, steps, skills, summary: json.summary || summaryFor(score, steps), engine: "ai", gradedAt: Date.now() };
}

export const skillName = (id: SkillId) => SKILLS.find((s) => s.id === id)?.name ?? id;
