"use client";

import { ArrowLeft, CheckCircle2, FileText, Search, SearchX, UserPen } from "lucide-react";
import { useMemo, useState } from "react";
import { QUESTION_TYPES, SUBJECTS, type Question, type Subject } from "@/data/gmasterData";
import { normalize } from "@/lib/gm/grader";
import { useStore } from "@/lib/gm/store";
import { btn, Card, input, scoreColor, SectionTitle, SubjectChip, SUBJECT_STYLE, Tag } from "./ui";
import { ProfileFilterBar } from "./Profile";

type Status = "all" | "solved" | "unsolved";

export function QuestionBank() {
  const { questions: allQuestions, data, openQuestion, filterSubjects, setShowAll } = useStore();
  const questions = useMemo(
    () => (filterSubjects ? allQuestions.filter((q) => filterSubjects.includes(q.subject)) : allQuestions),
    [allQuestions, filterSubjects],
  );
  const subjectsShown = SUBJECTS.filter((s) => !filterSubjects || filterSubjects.includes(s));
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [year, setYear] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState<Status>("all");
  const [query, setQuery] = useState("");

  const years = useMemo(() => {
    const ys = Array.from(new Set(questions.map((q) => q.year)));
    const key = (y: string) => {
      const n = parseInt(y.replace(/\D/g, ""), 10) || 0;
      return n * 2 + (y.includes("קיץ") ? 1 : 0);
    };
    return ys.sort((a, b) => key(b) - key(a));
  }, [questions]);

  const filtered = useMemo(() => {
    const terms = normalize(query).split(" ").filter(Boolean);
    return questions.filter((q) => {
      if (subject !== "all" && q.subject !== subject) return false;
      if (year !== "all" && q.year !== year) return false;
      if (type !== "all" && q.type !== type) return false;
      const solved = !!data.attempts[q.id]?.result;
      if (status === "solved" && !solved) return false;
      if (status === "unsolved" && solved) return false;
      if (terms.length) {
        const hay = normalize(`${q.subject} ${q.topic} ${q.prompt} ${q.source ?? ""} ${q.year} ${q.type}`);
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
  }, [questions, subject, year, type, status, query, data.attempts]);

  const solvedCount = questions.filter((q) => data.attempts[q.id]?.result).length;

  const clear = () => {
    setSubject("all");
    setYear("all");
    setType("all");
    setStatus("all");
    setQuery("");
  };

  return (
    <div>
      <SectionTitle
        kicker="מאגר שאלות וארכיון בחינות"
        title="בחרו שאלה והתחילו לתרגל"
        sub={`${questions.length} שאלות במאגר · ${solvedCount} כבר נבדקו`}
      />

      <ProfileFilterBar what="המאגר" />
      <Card className="mb-6 flex flex-col gap-4 p-4">
        <div className="relative">
          <Search className="absolute start-3 top-3 size-5 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש חופשי: חופש הביטוי, ביאליק, משל, הפרדת רשויות…"
            className={`${input} ps-10`}
            aria-label="חיפוש שאלות"
          />
        </div>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          <Pill active={subject === "all"} onClick={() => setSubject("all")}>
            כל המקצועות
          </Pill>
          {subjectsShown.map((s) => (
            <Pill key={s} active={subject === s} onClick={() => setSubject(s)} dot={SUBJECT_STYLE[s].dot}>
              {s}
            </Pill>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <select value={year} onChange={(e) => setYear(e.target.value)} className={input} aria-label="מועד">
            <option value="all">כל המועדים</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)} className={input} aria-label="סוג שאלה">
            <option value="all">כל סוגי השאלות</option>
            {QUESTION_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <div className="grid grid-cols-3 rounded-xl border border-line bg-paper p-1 text-sm font-semibold">
            {(
              [
                ["all", "הכל"],
                ["unsolved", "לא נפתרו"],
                ["solved", "נפתרו"],
              ] as [Status, string][]
            ).map(([v, l]) => (
              <button
                key={v}
                onClick={() => setStatus(v)}
                className={`rounded-lg py-1.5 transition ${status === v ? "bg-white text-brand shadow-sm" : "text-muted"}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="grid place-items-center gap-3 p-12 text-center">
          <SearchX className="size-10 text-muted" />
          <p className="font-semibold">לא נמצאו שאלות שמתאימות לסינון</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button onClick={clear} className={btn.secondary}>
              ניקוי כל המסננים
            </button>
            {filterSubjects && (
              <button onClick={() => setShowAll(true)} className={btn.ghost}>
                הצג שאלות מכל המקצועות
              </button>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((q) => (
            <QuestionCard key={q.id} q={q} best={data.attempts[q.id]?.bestScore} onOpen={() => openQuestion(q.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function Pill({
  active,
  onClick,
  children,
  dot,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  dot?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
        active ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand/40"
      }`}
    >
      {dot && <span className={`size-2 rounded-full ${active ? "bg-white" : dot}`} />}
      {children}
    </button>
  );
}

export function QuestionCard({ q, best, onOpen }: { q: Question; best?: number; onOpen: () => void }) {
  return (
    <Card className="flex flex-col gap-3 p-5 transition hover:border-brand/40 hover:shadow-md">
      <div className="flex flex-wrap items-center gap-2">
        <SubjectChip subject={q.subject} />
        <Tag>{q.year}</Tag>
        <Tag>{q.type}</Tag>
        <Tag>{q.points} נק׳</Tag>
        {q.custom && (
          <span className="inline-flex items-center gap-1 rounded-full bg-marker-soft px-2.5 py-0.5 text-xs font-semibold">
            <UserPen className="size-3" /> נוספה ידנית
          </span>
        )}
      </div>
      <div>
        <h3 className="font-bold">{q.topic}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{q.prompt}</p>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 pt-1">
        {best != null ? (
          <span className={`inline-flex items-center gap-1.5 text-sm font-bold ${scoreColor(best)}`}>
            <CheckCircle2 className="size-4" /> הציון הטוב ביותר: {best}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-sm text-muted">
            <FileText className="size-4" /> {q.source ? "כולל קטע מקור" : "שאלת ידע"}
          </span>
        )}
        <button onClick={onOpen} className={`${btn.primary} py-2 text-sm`}>
          {best != null ? "לתרגל שוב" : "לפתרון"} <ArrowLeft className="size-4" />
        </button>
      </div>
    </Card>
  );
}
