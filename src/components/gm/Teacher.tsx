"use client";

import { Check, Copy, ExternalLink, Link2, Plus, Send, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { QUESTION_TYPES, SKILLS, SUBJECTS, type Question, type QuestionType, type SkillId, type Subject } from "@/data/gmasterData";
import { encodePayload, useStore } from "@/lib/gm/store";
import { barColor, btn, Card, input, scoreColor, SectionTitle, SubjectChip, Tag } from "./ui";

type Tab = "add" | "link" | "class";

export function Teacher() {
  const [tab, setTab] = useState<Tab>("add");
  return (
    <div>
      <SectionTitle kicker="מצב מורה והוספת שאלות" title="בונים תרגול לכיתה" sub="הוסיפו שאלות משלכם, שלחו משימה בקישור, וראו איפה הכיתה מתקשה." />
      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto">
        {(
          [
            ["add", "הוסף שאלה חדשה", Plus],
            ["link", "צור קישור למשימה", Link2],
            ["class", "תמונת מצב כיתתית", Users],
          ] as [Tab, string, React.ElementType][]
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 font-semibold transition ${
              tab === id ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand/40"
            }`}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>
      {tab === "add" && <AddQuestion />}
      {tab === "link" && <AssignmentLink />}
      {tab === "class" && <ClassOverview />}
    </div>
  );
}

// ---------- Add question ----------

const STEP_LABELS = ["ציין", "הצג", "הסבר"];
const STEP_PLACEHOLDERS = ["זיהוי המושג", "הצגת המושג", "קישור לקטע"];

interface StepDraft {
  title: string;
  points: string;
  keywords: string;
}

function currentSeason() {
  const d = new Date();
  return `${d.getMonth() >= 2 && d.getMonth() <= 7 ? "קיץ" : "חורף"} ${d.getFullYear()}`;
}

function AddQuestion() {
  const { addQuestion, toast, data, deleteQuestion, openQuestion } = useStore();
  const [subject, setSubject] = useState<Subject>("אזרחות");
  const [topic, setTopic] = useState("");
  const [year, setYear] = useState(currentSeason);
  const [type, setType] = useState<QuestionType>("שאלת אירוע");
  const [source, setSource] = useState("");
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState("");
  const [steps, setSteps] = useState<StepDraft[]>([
    { title: "", points: "4", keywords: "" },
    { title: "", points: "6", keywords: "" },
    { title: "", points: "6", keywords: "" },
  ]);
  const [errors, setErrors] = useState<string[]>([]);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const total = steps.reduce((s, x) => s + (parseInt(x.points, 10) || 0), 0);

  const setStep = (i: number, patch: Partial<StepDraft>) => setSteps((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const publish = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: string[] = [];
    if (!topic.trim()) errs.push("נושא");
    if (prompt.trim().length < 10) errs.push("נוסח השאלה");
    if (model.trim().length < 20) errs.push("תשובה לדוגמה");
    steps.forEach((s, i) => {
      if (!s.keywords.trim()) errs.push(`מושגים נדרשים בשלב ${i + 1}`);
      if (!(parseInt(s.points, 10) > 0)) errs.push(`ניקוד בשלב ${i + 1}`);
    });
    setErrors(errs);
    if (errs.length) {
      toast("יש למלא את כל השדות המסומנים", "error");
      return;
    }
    const skills: SkillId[] = ["concept", "theory", source.trim() ? "evidence" : "analysis"];
    const q: Question = {
      id: `custom-${Date.now().toString(36)}`,
      subject,
      topic: topic.trim(),
      year: year.trim() || currentSeason(),
      points: total,
      type,
      source: source.trim() || undefined,
      sourceTitle: source.trim() ? "קטע מקור" : undefined,
      prompt: prompt.trim(),
      modelAnswer: model.trim(),
      rubric: steps.map((s, i) => ({
        label: STEP_LABELS[i],
        title: s.title.trim() || STEP_PLACEHOLDERS[i],
        points: parseInt(s.points, 10),
        keywords: s.keywords
          .split(/[,،\n]/)
          .map((k) => k.trim().split("/").map((x) => x.trim()).filter(Boolean).join("|"))
          .filter(Boolean),
        skill: skills[i],
        needsQuote: i === 2 && !!source.trim(),
      })),
      custom: true,
    };
    addQuestion(q);
    toast("השאלה פורסמה במאגר! 🎉");
    setTopic("");
    setSource("");
    setPrompt("");
    setModel("");
    setSteps((s) => s.map((x) => ({ ...x, title: "", keywords: "" })));
  };

  const err = (name: string) => errors.some((e) => e.startsWith(name));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card className="p-6">
        <form onSubmit={publish} className="flex flex-col gap-4" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="מקצוע">
              <select value={subject} onChange={(e) => setSubject(e.target.value as Subject)} className={input}>
                {SUBJECTS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="נושא" error={err("נושא")}>
              <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="למשל: שלטון החוק" className={input} />
            </Field>
            <Field label="מועד">
              <input value={year} onChange={(e) => setYear(e.target.value)} placeholder="קיץ 2025" className={input} />
            </Field>
            <Field label="סוג שאלה">
              <select value={type} onChange={(e) => setType(e.target.value as QuestionType)} className={input}>
                {QUESTION_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="קטע מקור (אופציונלי)">
            <textarea value={source} onChange={(e) => setSource(e.target.value)} rows={4} placeholder="הדביקו כאן את האירוע / הקטע…" className={input} />
          </Field>
          <Field label="נוסח השאלה" error={err("נוסח השאלה")}>
            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} placeholder="ציין… הצג… והסבר…" className={input} />
          </Field>

          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="font-bold">מחוון – 3 שלבים</span>
              <span className="text-sm text-muted">סה״כ {total} נק׳</span>
            </div>
            <div className="flex flex-col gap-3">
              {steps.map((s, i) => (
                <div key={i} className="rounded-xl border border-line bg-paper p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="rounded-lg bg-brand px-2.5 py-1 text-sm font-bold text-white">
                      {i + 1}. {STEP_LABELS[i]}
                    </span>
                    <input
                      value={s.title}
                      onChange={(e) => setStep(i, { title: e.target.value })}
                      placeholder={STEP_PLACEHOLDERS[i]}
                      className={`${input} py-1.5`}
                      aria-label={`כותרת שלב ${i + 1}`}
                    />
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={s.points}
                      onChange={(e) => setStep(i, { points: e.target.value })}
                      className={`${input} w-20 py-1.5 ${err(`ניקוד בשלב ${i + 1}`) ? "border-bad" : ""}`}
                      aria-label={`ניקוד שלב ${i + 1}`}
                    />
                  </div>
                  <input
                    value={s.keywords}
                    onChange={(e) => setStep(i, { keywords: e.target.value })}
                    placeholder="מושגים נדרשים, מופרדים בפסיק. חלופות עם / (למשל: שלטון החוק, סמכות/בגבולות הסמכות)"
                    className={`${input} py-2 text-sm ${err(`מושגים נדרשים בשלב ${i + 1}`) ? "border-bad" : ""}`}
                    aria-label={`מושגים נדרשים שלב ${i + 1}`}
                  />
                </div>
              ))}
            </div>
          </div>

          <Field label="תשובה לדוגמה" error={err("תשובה לדוגמה")}>
            <textarea value={model} onChange={(e) => setModel(e.target.value)} rows={5} className={input} />
          </Field>

          {errors.length > 0 && <p className="rounded-xl bg-red-50 p-3 text-sm text-bad">חסר: {errors.join(" · ")}</p>}

          <button type="submit" className={`${btn.primary} py-3 text-lg`}>
            <Send className="size-5" /> פרסום למאגר
          </button>
        </form>
      </Card>

      <div className="flex flex-col gap-4">
        <Card className="p-5">
          <h3 className="mb-2 font-bold">טיפים לכתיבת מחוון</h3>
          <ul className="flex flex-col gap-2 text-sm text-muted">
            <li>• בשלב &quot;ציין&quot; כתבו רק את המושג עצמו – הבודק יחפש אותו בתיבה הראשונה.</li>
            <li>• בשלב &quot;הצג&quot; פרטו 3–5 רכיבים של המושג.</li>
            <li>• אם יש קטע מקור, השלב השלישי ידרוש ציטוט מהקטע באופן אוטומטי.</li>
          </ul>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 font-bold">השאלות שהוספתם ({data.customQuestions.length})</h3>
          {data.customQuestions.length === 0 ? (
            <p className="text-sm text-muted">עדיין לא נוספו שאלות.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.customQuestions.map((q) => (
                <li key={q.id} className="flex items-center gap-2 rounded-xl border border-line p-2.5">
                  <SubjectChip subject={q.subject} />
                  <button onClick={() => openQuestion(q.id)} className="flex-1 truncate text-start text-sm font-semibold hover:text-brand">
                    {q.topic}
                  </button>
                  {confirmDel === q.id ? (
                    <button
                      onClick={() => {
                        deleteQuestion(q.id);
                        setConfirmDel(null);
                        toast("השאלה נמחקה", "info");
                      }}
                      className="rounded-lg bg-bad px-2 py-1 text-xs font-semibold text-white"
                    >
                      למחוק?
                    </button>
                  ) : (
                    <button onClick={() => setConfirmDel(q.id)} className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-bad" aria-label="מחיקת שאלה">
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: boolean; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className={`text-sm font-semibold ${error ? "text-bad" : ""}`}>
        {label}
        {error && " – שדה חובה"}
      </span>
      {children}
    </label>
  );
}

// ---------- Assignment link ----------

function AssignmentLink() {
  const { questions, toast } = useStore();
  const [selected, setSelected] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  const toggle = (id: string) => {
    setLink("");
    setSelected((s) => {
      if (s.includes(id)) return s.filter((x) => x !== id);
      if (s.length >= 3) {
        toast("אפשר לבחור עד 3 שאלות למשימה", "error");
        return s;
      }
      return [...s, id];
    });
  };

  const generate = () => {
    if (selected.length < 2) {
      toast("בחרו לפחות 2 שאלות", "error");
      return;
    }
    const params = new URLSearchParams({ assign: selected.join(",") });
    if (title.trim()) params.set("t", title.trim());
    const custom = questions.filter((q) => q.custom && selected.includes(q.id));
    if (custom.length) params.set("q", encodePayload(custom.map((q) => ({ ...q, custom: undefined }))));
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    setLink(url);
    setCopied(false);
    toast("הקישור נוצר – אפשר לשלוח לכיתה");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast("הקישור הועתק ללוח");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("לא הצלחנו להעתיק – סמנו את הקישור והעתיקו ידנית", "error");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <Card className="p-5">
        <h2 className="mb-1 font-bold">בחרו 2–3 שאלות</h2>
        <p className="mb-4 text-sm text-muted">נבחרו {selected.length}/3</p>
        <ul className="flex flex-col gap-2">
          {questions.map((q) => {
            const on = selected.includes(q.id);
            return (
              <li key={q.id}>
                <button
                  onClick={() => toggle(q.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-start transition ${on ? "border-brand bg-brand-soft" : "border-line hover:border-brand/40"}`}
                  aria-pressed={on}
                >
                  <span className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${on ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>
                    {on && <Check className="size-4" />}
                  </span>
                  <SubjectChip subject={q.subject} />
                  <span className="flex-1 truncate font-semibold">{q.topic}</span>
                  <span className="hidden sm:inline">
                    <Tag>{q.points} נק׳</Tag>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
      <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <Card className="flex flex-col gap-3 p-5">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">שם המשימה (אופציונלי)</span>
            <input value={title} onChange={(e) => { setTitle(e.target.value); setLink(""); }} placeholder="שיעורי בית – שבוע 12" className={input} />
          </label>
          <button onClick={generate} disabled={selected.length < 2} className={btn.primary}>
            <Link2 className="size-4" /> צור קישור למשימה
          </button>
          {link && (
            <div className="gm-enter flex flex-col gap-2 rounded-xl bg-paper p-3">
              <input readOnly value={link} dir="ltr" onFocus={(e) => e.target.select()} className={`${input} text-left text-xs`} aria-label="קישור למשימה" />
              <div className="grid grid-cols-2 gap-2">
                <button onClick={copy} className={btn.secondary}>
                  {copied ? <Check className="size-4 text-ok" /> : <Copy className="size-4" />} {copied ? "הועתק" : "העתקה"}
                </button>
                <a href={link} target="_blank" rel="noreferrer" className={btn.secondary}>
                  <ExternalLink className="size-4" /> תצוגה מקדימה
                </a>
              </div>
            </div>
          )}
        </Card>
        <p className="text-xs text-muted">
          הקישור פותח אצל התלמידים תצוגת משימה עם השאלות שבחרתם. שאלות שהוספתם בעצמכם נשמרות בתוך הקישור, כך שהן נפתחות גם במכשירים אחרים.
        </p>
      </div>
    </div>
  );
}

// ---------- Class overview ----------

const SAMPLE_CLASS: { name: string; solved: number; avg: number; skills: Record<SkillId, number> }[] = [
  { name: "נועה כ.", solved: 9, avg: 86, skills: { concept: 92, theory: 84, evidence: 81, analysis: 78, structure: 88 } },
  { name: "איתי מ.", solved: 6, avg: 71, skills: { concept: 85, theory: 66, evidence: 58, analysis: 62, structure: 70 } },
  { name: "מאיה ש.", solved: 8, avg: 78, skills: { concept: 88, theory: 74, evidence: 69, analysis: 71, structure: 80 } },
  { name: "עומר ל.", solved: 4, avg: 58, skills: { concept: 72, theory: 51, evidence: 44, analysis: 49, structure: 55 } },
  { name: "תמר ב.", solved: 7, avg: 82, skills: { concept: 90, theory: 80, evidence: 76, analysis: 70, structure: 84 } },
  { name: "יונתן ר.", solved: 5, avg: 64, skills: { concept: 80, theory: 60, evidence: 52, analysis: 55, structure: 61 } },
  { name: "שירה א.", solved: 10, avg: 90, skills: { concept: 95, theory: 90, evidence: 86, analysis: 84, structure: 91 } },
  { name: "דניאל ג.", solved: 3, avg: 52, skills: { concept: 66, theory: 48, evidence: 39, analysis: 45, structure: 50 } },
];

function ClassOverview() {
  const { data } = useStore();
  const mySolved = Object.values(data.attempts).filter((a) => a.result);
  const myAvg = mySolved.length ? Math.round(mySolved.reduce((s, a) => s + (a.bestScore ?? 0), 0) / mySolved.length) : null;
  const rows = [...SAMPLE_CLASS];
  const classAvg = Object.fromEntries(
    SKILLS.map((s) => [s.id, Math.round(rows.reduce((t, r) => t + r.skills[s.id], 0) / rows.length)]),
  ) as Record<SkillId, number>;
  const weakest = [...SKILLS].sort((a, b) => classAvg[a.id] - classAvg[b.id]).slice(0, 2);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-muted">ממוצע כיתתי</p>
          <p className="font-display text-3xl font-bold">{Math.round(rows.reduce((s, r) => s + r.avg, 0) / rows.length)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted">שאלות שנפתרו בכיתה</p>
          <p className="font-display text-3xl font-bold">{rows.reduce((s, r) => s + r.solved, 0)}</p>
        </Card>
        <Card className="border-bad/30 bg-red-50 p-5">
          <p className="text-sm text-bad">המיומנויות החלשות בכיתה</p>
          <p className="font-display text-lg font-bold">{weakest.map((w) => `${w.name} (${classAvg[w.id]})`).join(" · ")}</p>
        </Card>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-line bg-paper text-start">
              <th className="p-3 text-start font-bold">תלמיד/ה</th>
              <th className="p-3 text-start font-bold">נפתרו</th>
              <th className="p-3 text-start font-bold">ממוצע</th>
              {SKILLS.map((s) => (
                <th key={s.id} className={`p-3 text-start font-bold ${weakest.some((w) => w.id === s.id) ? "text-bad" : ""}`}>
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line bg-marker-soft/60">
              <td className="p-3 font-bold">אתם (המכשיר הזה)</td>
              <td className="p-3">{mySolved.length}</td>
              <td className={`p-3 font-bold ${myAvg == null ? "text-muted" : scoreColor(myAvg)}`}>{myAvg ?? "—"}</td>
              {SKILLS.map((s) => (
                <td key={s.id} className="p-3">
                  <SkillCell v={data.skills[s.id]} />
                </td>
              ))}
            </tr>
            {rows.map((r) => (
              <tr key={r.name} className="border-b border-line last:border-0">
                <td className="p-3 font-semibold">{r.name}</td>
                <td className="p-3">{r.solved}</td>
                <td className={`p-3 font-bold ${scoreColor(r.avg)}`}>{r.avg}</td>
                {SKILLS.map((s) => (
                  <td key={s.id} className="p-3">
                    <SkillCell v={r.skills[s.id]} />
                  </td>
                ))}
              </tr>
            ))}
            <tr className="bg-paper font-bold">
              <td className="p-3">ממוצע כיתתי</td>
              <td className="p-3" />
              <td className="p-3" />
              {SKILLS.map((s) => (
                <td key={s.id} className="p-3">
                  <SkillCell v={classAvg[s.id]} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </Card>
      <p className="text-xs text-muted">
        נתוני התלמידים בטבלה הם כיתה לדוגמה. בגרסה זו ההתקדמות של כל תלמיד נשמרת במכשיר שלו בלבד; השורה &quot;אתם&quot; מציגה את הנתונים האמיתיים מהמכשיר הזה.
      </p>
    </div>
  );
}

function SkillCell({ v }: { v: number | undefined }) {
  if (v == null) return <span className="text-muted">—</span>;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-line">
        <div className={`h-full ${barColor(v)}`} style={{ width: `${v}%` }} />
      </div>
      <span className="tabular-nums">{v}</span>
    </div>
  );
}
