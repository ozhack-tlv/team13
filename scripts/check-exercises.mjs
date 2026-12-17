// Checks the built-in exercise bank: ids, options, hints, counts per subject.
// Usage: node scripts/check-exercises.mjs

import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const dir = path.resolve("src/data/exercises");
const SUBJECTS = ["מתמטיקה", "אנגלית", "פיזיקה", "כימיה", "ביולוגיה", "היסטוריה", "אזרחות", "ספרות", "תנ״ך", "לשון"];
/** allowed study units per subject (null = the subject has no levels) */
const UNITS = { מתמטיקה: [3, 4, 5], אנגלית: [3, 4, 5], פיזיקה: [5], כימיה: [5], ביולוגיה: [5] };
const katex = require("katex");

/** problems in the LaTeX of one text: unbalanced dollars, Hebrew inside a formula, a formula KaTeX cannot read */
function mathProblems(value) {
  const out = [];
  const rest = value.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (_m, a, b) => {
    const tex = a ?? b;
    if (/[\u0590-\u05ff]/.test(tex)) out.push(`Hebrew inside a formula: ${tex.slice(0, 40)}`);
    try {
      katex.renderToString(tex, { throwOnError: true, strict: "ignore" });
    } catch (e) {
      out.push(`KaTeX: ${String(e.message).slice(0, 90)}`);
    }
    return " ";
  });
  if (rest.includes("$")) out.push("unbalanced $");
  return out;
}
const GRADES = ["י'", 'י"א', 'י"ב'];
const LEVELS = ["בסיסי", "תרגול", "רמת בגרות"];
const MIN_PER_SUBJECT = 25;

/** every item exported from the subject files of one folder */
function load(folder) {
  const out = [];
  for (const file of readdirSync(folder)) {
    if (file === "index.ts" || file === "types.ts" || !file.endsWith(".ts")) continue;
    const js = ts.transpileModule(readFileSync(path.join(folder, file), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const mod = { exports: {} };
    vm.runInNewContext(js, { module: mod, exports: mod.exports, require: () => ({}) });
    for (const list of Object.values(mod.exports)) if (Array.isArray(list)) out.push(...list.map((e) => ({ ...e, file })));
  }
  return out;
}

const all = load(dir);
const cards = load(path.join(dir, "flashcards"));
const MIN_CARDS = 15;

const problems = [];
const ids = new Set();
const text = (v) => typeof v === "string" && v.trim().length > 0;
for (const e of all) {
  const bad = (msg) => problems.push(`${e.file} ${e.id}: ${msg}`);
  if (ids.has(e.id)) bad("duplicate id");
  ids.add(e.id);
  if (!SUBJECTS.includes(e.subject)) bad(`subject ${e.subject}`);
  if (!GRADES.includes(e.grade)) bad(`grade ${e.grade}`);
  if (!LEVELS.includes(e.difficulty)) bad(`difficulty ${e.difficulty}`);
  if (!(UNITS[e.subject] ?? [null]).includes(e.units)) bad(`units ${e.units}`);
  for (const v of [e.question, e.correctAnswer, e.fullSolution, ...(e.options ?? []), ...(e.hints ?? [])]) for (const m of mathProblems(String(v ?? ""))) bad(m);
  for (const f of ["topic", "subtopic", "question", "correctAnswer", "fullSolution"]) if (!text(e[f])) bad(`empty ${f}`);
  if (!Array.isArray(e.hints) || e.hints.length !== 2 || !e.hints.every(text)) bad("needs exactly 2 hints");
  if (e.type === "multiple_choice") {
    if (!Array.isArray(e.options) || e.options.length !== 4) bad("needs 4 options");
    else {
      if (new Set(e.options).size !== 4) bad("repeated option");
      if (!e.options.includes(e.correctAnswer)) bad("correctAnswer is not one of the options");
    }
  } else if (e.type === "open_guided") {
    if (e.options) bad("open question with options");
  } else bad(`type ${e.type}`);
  const whole = JSON.stringify(e);
  if (/```|~~~|\*\*/.test(whole)) bad("markdown leftovers");
  if (!UNITS[e.subject] && whole.includes("$")) bad("a formula in a subject without formulas");
}

for (const s of SUBJECTS) {
  const list = all.filter((e) => e.subject === s);
  const count = (key, values) => values.map((v) => `${v}: ${list.filter((e) => e[key] === v).length}`).join(", ");
  const mc = list.filter((e) => e.type === "multiple_choice");
  const pos = [0, 1, 2, 3].map((i) => mc.filter((e) => e.options?.indexOf(e.correctAnswer) === i).length);
  const levels = UNITS[s]?.length > 1 ? ` | units ${count("units", UNITS[s])}` : "";
  console.log(`${s}: ${list.length} exercises, ${new Set(list.map((e) => e.topic)).size} topics${levels}`);
  console.log(`   ${count("grade", GRADES)} | ${count("difficulty", LEVELS)} | multiple choice ${mc.length}, correct at ${pos.join("/")}`);
  if (list.length < MIN_PER_SUBJECT) problems.push(`${s}: only ${list.length} exercises`);
}

// flashcards
for (const c of cards) {
  const bad = (msg) => problems.push(`flashcards/${c.file} ${c.id}: ${msg}`);
  if (ids.has(c.id)) bad("duplicate id");
  ids.add(c.id);
  if (!SUBJECTS.includes(c.subject)) bad(`subject ${c.subject}`);
  if (!GRADES.includes(c.grade)) bad(`grade ${c.grade}`);
  if (!LEVELS.includes(c.difficulty)) bad(`difficulty ${c.difficulty}`);
  if (!(UNITS[c.subject] ?? [null]).includes(c.units)) bad(`units ${c.units}`);
  for (const v of [c.front, c.back, c.example]) for (const m of mathProblems(String(v ?? ""))) bad(m);
  for (const f of ["topic", "subtopic", "front", "back", "example"]) if (!text(c[f])) bad(`empty ${f}`);
  if (text(c.front) && c.front.length > 90) bad("front is too long");
  if (text(c.back) && c.back.length > 520) bad("back is too long");
  if (/\n|```|\*\*/.test([c.front, c.back, c.example].join(" "))) bad("line break / markdown in a card");
}
console.log("");
const exerciseTopics = new Set(all.map((e) => `${e.subject}|${e.topic}`));
for (const s of SUBJECTS) {
  const list = cards.filter((c) => c.subject === s);
  const newTopics = [...new Set(list.map((c) => c.topic))].filter((t) => !exerciseTopics.has(`${s}|${t}`));
  console.log(`${s}: ${list.length} flashcards, ${new Set(list.map((c) => c.topic)).size} topics${newTopics.length ? ` (not in the exercise bank: ${newTopics.join(", ")})` : ""}`);
  if (list.length < MIN_CARDS) problems.push(`${s}: only ${list.length} flashcards`);
}

console.log(problems.length ? `\n${problems.length} problems:\n${problems.join("\n")}` : "\nall good");
process.exit(problems.length ? 1 : 0);
