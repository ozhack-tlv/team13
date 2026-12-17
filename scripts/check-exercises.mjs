// Checks the built-in exercise bank: ids, options, hints, counts per subject.
// Usage: node scripts/check-exercises.mjs

import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const dir = path.resolve("src/data/exercises");
const SUBJECTS = ["היסטוריה", "אזרחות", "ספרות", "תנ״ך", "לשון"];
const GRADES = ["י'", 'י"א', 'י"ב'];
const LEVELS = ["בסיסי", "תרגול", "רמת בגרות"];
const MIN_PER_SUBJECT = 45;

const all = [];
for (const file of readdirSync(dir)) {
  if (file === "index.ts" || file === "types.ts" || !file.endsWith(".ts")) continue;
  const js = ts.transpileModule(readFileSync(path.join(dir, file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(js, { module: mod, exports: mod.exports, require: () => ({}) });
  for (const list of Object.values(mod.exports)) if (Array.isArray(list)) all.push(...list.map((e) => ({ ...e, file })));
}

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
  if (e.units !== null) bad("units must be null");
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
  if (/\$[^$]+\$|```|~~~|\*\*/.test(whole)) bad("markdown / LaTeX leftovers");
}

for (const s of SUBJECTS) {
  const list = all.filter((e) => e.subject === s);
  const count = (key, values) => values.map((v) => `${v}: ${list.filter((e) => e[key] === v).length}`).join(", ");
  const mc = list.filter((e) => e.type === "multiple_choice");
  const pos = [0, 1, 2, 3].map((i) => mc.filter((e) => e.options?.indexOf(e.correctAnswer) === i).length);
  console.log(`${s}: ${list.length} exercises, ${new Set(list.map((e) => e.topic)).size} topics`);
  console.log(`   ${count("grade", GRADES)} | ${count("difficulty", LEVELS)} | multiple choice ${mc.length}, correct at ${pos.join("/")}`);
  if (list.length < MIN_PER_SUBJECT) problems.push(`${s}: only ${list.length} exercises`);
}

console.log(problems.length ? `\n${problems.length} problems:\n${problems.join("\n")}` : "\nall good");
process.exit(problems.length ? 1 : 0);
