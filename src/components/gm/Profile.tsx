"use client";

import { Check, Filter, FilterX, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { classLabel, GRADES, PROFILE_SUBJECTS, type Grade, type Profile, type ProfileSubject } from "@/lib/gm/profile";
import type { ClassList } from "@/lib/gm/schoolTypes";
import { useStore } from "@/lib/gm/store";
import { btn, input, Modal } from "./ui";

export function ProfileModal() {
  const { profileOpen, setProfileOpen, data } = useStore();
  const firstTime = !data.profile;
  return (
    <Modal
      open={profileOpen}
      onClose={() => setProfileOpen(false)}
      title={firstTime ? "ברוכים הבאים ל-gmaster! 👋" : "פרופיל והגדרות"}
      wide
    >
      <ProfileForm onDone={() => setProfileOpen(false)} />
    </Modal>
  );
}

const CLASSES_KEY = "gmaster:classes:v1";

/** Which classes exist in each grade, checked against the school's Shahaf site */
function useClassList() {
  const [list, setList] = useState<ClassList | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/shahaf-classes")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: ClassList) => {
        if (!alive) return;
        setList(d);
        try {
          localStorage.setItem(CLASSES_KEY, JSON.stringify(d));
        } catch {
          /* storage full */
        }
      })
      .catch(() => {
        if (!alive) return;
        try {
          const raw = localStorage.getItem(CLASSES_KEY);
          if (raw) setList(JSON.parse(raw));
          else setFailed(true);
        } catch {
          setFailed(true);
        }
      });
    return () => {
      alive = false;
    };
  }, []);
  return { list, failed };
}

/** The profile form. `inline` = shown inside the settings page (no cancel button) */
export function ProfileForm({ onDone, inline = false }: { onDone: () => void; inline?: boolean }) {
  const { data, setProfile, toast } = useStore();
  const p = data.profile;
  const [name, setName] = useState(p?.name ?? "");
  const [grade, setGrade] = useState<Grade | null>(p?.grade ?? null);
  const [classNum, setClassNum] = useState<number | null>(p?.classNum ?? null);
  const [subjects, setSubjects] = useState<ProfileSubject[]>(p?.subjects ?? ["אזרחות", "היסטוריה", "ספרות", "תנ״ך", "לשון"]);
  const [tried, setTried] = useState(false);
  const { list, failed } = useClassList();
  // classes of the chosen grade; if the school list is unavailable, fall back to 1–12
  const gradeClasses = grade ? (list?.classes[grade] ?? (failed ? Array.from({ length: 12 }, (_, i) => i + 1) : null)) : null;
  const classValid = !!classNum && (!gradeClasses || gradeClasses.includes(classNum));

  const errors = {
    name: name.trim().length < 2,
    grade: !grade,
    classNum: !classValid,
    subjects: subjects.length === 0,
  };
  const invalid = Object.values(errors).some(Boolean);

  const toggle = (s: ProfileSubject) => setSubjects((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  const save = () => {
    setTried(true);
    if (invalid || !grade || !classNum || !classValid) {
      toast("השלימו את כל השדות המסומנים", "error");
      return;
    }
    const profile: Profile = { name: name.trim(), grade, classNum, subjects };
    setProfile(profile);
    toast(`נשמר! מעכשיו התוכן מותאם ל${classLabel(profile)}`);
    onDone();
  };

  return (
    <div className="flex flex-col gap-5">
      {!p && <p className="-mt-2 text-muted">ספרו לנו מי אתם, ונתאים את המאגר, מערכת השעות ולוח המבחנים בדיוק לכיתה ולמקצועות שלכם.</p>}

      <label className="flex flex-col gap-1">
        <span className={`text-sm font-semibold ${tried && errors.name ? "text-bad" : ""}`}>שם מלא{tried && errors.name && " – לפחות 2 תווים"}</span>
        <div className="relative">
          <UserRound className="absolute start-3 top-3 size-4 text-muted" />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="למשל: נועה כהן" className={`${input} ps-9`} maxLength={40} autoFocus={!inline} />
        </div>
      </label>

      <div>
        <p className={`mb-2 text-sm font-semibold ${tried && errors.grade ? "text-bad" : ""}`}>שכבה{tried && errors.grade && " – בחרו שכבה"}</p>
        <div className="grid grid-cols-3 gap-2">
          {GRADES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGrade(g.id)}
              aria-pressed={grade === g.id}
              className={`rounded-xl border-2 py-3 font-display text-xl font-bold transition ${
                grade === g.id ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-brand/40"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className={`text-sm font-semibold ${tried && errors.classNum ? "text-bad" : ""}`}>מספר כיתה{tried && errors.classNum && " – בחרו כיתה"}</p>
          {grade && classNum && classValid && (
            <span className="rounded-full bg-marker px-3 py-0.5 font-display text-sm font-bold">{classLabel({ grade, classNum })}</span>
          )}
        </div>
        {!grade ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-muted">בחרו קודם שכבה, ונציג את הכיתות שיש בה.</p>
        ) : !gradeClasses ? (
          <div className="flex gap-1.5" aria-label="טוען את רשימת הכיתות">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-10 flex-1 animate-pulse rounded-lg bg-line/60" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6">
              {gradeClasses.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setClassNum(n)}
                  aria-pressed={classNum === n}
                  className={`rounded-lg border py-2 font-semibold transition ${
                    classNum === n ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-brand/40"
                  }`}
                >
                  {classLabel({ grade, classNum: n })}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted">
              {failed && !list
                ? "לא הצלחנו לבדוק מול שחף אילו כיתות יש בשכבה, אז מוצגות כל האפשרויות."
                : `בשכבת ${GRADES.find((g) => g.id === grade)?.label ?? grade} יש ${gradeClasses.length} כיתות לפי מערכת שחף${list?.source === "saved" ? " (רשימה שמורה, שחף לא זמין כרגע)" : ""}.`}
            </p>
          </>
        )}
      </div>

      <div>
        <p className={`mb-2 text-sm font-semibold ${tried && errors.subjects ? "text-bad" : ""}`}>
          מקצועות הלימוד שלי{tried && errors.subjects && " – בחרו לפחות מקצוע אחד"}
        </p>
        <div className="flex flex-wrap gap-2">
          {PROFILE_SUBJECTS.map((s) => {
            const on = subjects.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggle(s)}
                aria-pressed={on}
                className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                  on ? "border-brand bg-brand-soft text-brand" : "border-line bg-white text-muted hover:border-brand/40"
                }`}
              >
                {on && <Check className="size-3.5" />}
                {s}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button onClick={save} className={`${btn.primary} flex-1 py-3`}>
          {p ? "שמירת שינויים" : "בואו נתחיל"}
        </button>
        {!inline && (
          <button onClick={onDone} className={btn.ghost}>
            {p ? "ביטול" : "אחר כך"}
          </button>
        )}
      </div>
    </div>
  );
}

/** "Filtered by your profile · show all" banner used by filtered screens */
export function ProfileFilterBar({ what = "התוכן" }: { what?: string }) {
  const { data, setShowAll, setProfileOpen } = useStore();
  const p = data.profile;
  if (!p) {
    return (
      <button
        onClick={() => setProfileOpen(true)}
        className="mb-4 flex w-full items-center gap-2 rounded-xl border border-dashed border-brand/40 bg-brand-soft/50 px-4 py-2.5 text-start text-sm font-semibold text-brand"
      >
        <Filter className="size-4" /> הגדירו פרופיל כדי לראות רק את המקצועות והכיתה שלכם
      </button>
    );
  }
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm shadow-[0_1px_2px_rgba(22,32,58,0.06)] ring-1 ring-line">
      {data.showAll ? <FilterX className="size-4 text-muted" /> : <Filter className="size-4 text-brand" />}
      <span className="flex-1">
        {data.showAll ? (
          <>מוצג {what} המלא, בלי סינון</>
        ) : (
          <>
            {what} מסונן ל<b>{classLabel(p)}</b> · {p.subjects.join(", ")}
          </>
        )}
      </span>
      <button onClick={() => setShowAll(!data.showAll)} className="rounded-lg bg-brand-soft px-3 py-1 font-semibold text-brand hover:bg-brand hover:text-white">
        {data.showAll ? "סנן לפי הפרופיל" : "הצג הכל"}
      </button>
    </div>
  );
}
