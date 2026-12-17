"use client";

// App-wide state, persisted in localStorage (and in the account, see Account.tsx).

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Exercise, Flashcard } from "@/data/exercises/types";
import { QUESTIONS, type Question, type SkillId } from "@/data/gmasterData";
import type { AiConfig, AnswerInput, GradeResult } from "./grader";
import type { Profile } from "./profile";

export type View =
  | "home"
  | "dashboard"
  | "practice"
  | "bank"
  | "workspace"
  | "mastery"
  | "study"
  | "sim"
  | "teacher"
  | "assignment"
  | "schedule"
  | "archive"
  | "space"
  | "studio";

/** URL path of every screen */
export const VIEW_PATHS: Record<View, string> = {
  home: "/",
  dashboard: "/dashboard",
  practice: "/practice",
  bank: "/bank",
  workspace: "/workspace",
  mastery: "/mastery",
  study: "/study",
  sim: "/simulation",
  teacher: "/teacher",
  assignment: "/assignment",
  schedule: "/schedule",
  archive: "/archive",
  space: "/space",
  studio: "/studio",
};

export function viewFromPath(pathname: string): View {
  const clean = pathname.replace(/\/+$/, "") || "/";
  // every Bagrut exam has its own address under /archive/…
  if (clean.startsWith(`${VIEW_PATHS.archive}/`)) return "archive";
  const hit = (Object.keys(VIEW_PATHS) as View[]).find((v) => VIEW_PATHS[v] === clean);
  return hit ?? "home";
}

/** Change the URL without a page load (Next.js syncs usePathname with pushState) */
function navigate(url: string, replace = false) {
  if (window.location.pathname + window.location.search === url) return;
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

export interface Highlight {
  start: number;
  end: number;
  text: string;
}

export interface Attempt {
  answer: AnswerInput;
  highlights: Highlight[];
  result?: GradeResult;
  bestScore?: number;
  updatedAt: number;
}

export interface SimState {
  questionIds: string[];
  endsAt: number;
  answers: Record<string, string>;
  current: number;
  finished?: { results: Record<string, GradeResult>; score: number; usedMs: number };
  startedAt: number;
}

export interface Assignment {
  ids: string[];
  title?: string;
}

/** Progress in the exercise bank (the "תרגול" screen) */
export interface PracticeState {
  /** the last result of every exercise the student answered: ok, number of tries, when */
  results: Record<string, { ok: boolean; n: number; at: number }>;
  bookmarks: Record<string, true>;
  /** exercises created for this student by a language model */
  generated: Exercise[];
  /** the last confidence rating of every flashcard: 0 = did not remember, 1 = almost, 2 = knows it */
  cards?: Record<string, { level: CardLevel; n: number; at: number }>;
  /** flashcards created for this student from a topic or from their own material */
  generatedCards?: Flashcard[];
}
export type CardLevel = 0 | 1 | 2;
export const EMPTY_PRACTICE: PracticeState = { results: {}, bookmarks: {}, generated: [] };
const MAX_GENERATED = 80;

export interface Data {
  version: 1;
  customQuestions: Question[];
  attempts: Record<string, Attempt>;
  skills: Partial<Record<SkillId, number>>;
  skillSamples: Partial<Record<SkillId, number>>;
  flashcards: Record<string, "known" | "review">;
  sim: SimState | null;
  profile?: Profile;
  /** Ignore the profile filter and show everything */
  showAll?: boolean;
  /** Study-plan sessions marked as done */
  studyDone?: Record<string, boolean>;
  practice?: PracticeState;
}

const EMPTY: Data = {
  version: 1,
  customQuestions: [],
  attempts: {},
  skills: {},
  skillSamples: {},
  flashcards: {},
  sim: null,
};

const KEY = "gmaster:data:v1";
const AI_KEY = "gmaster:ai:v1";

export const emptyAnswer = (): AnswerInput => ({ mode: "guided", parts: ["", "", ""], free: "" });

interface Toast {
  id: number;
  text: string;
  kind: "success" | "error" | "info";
}

interface Ctx {
  data: Data;
  ready: boolean;
  questions: Question[];
  view: View;
  activeId: string | null;
  assignment: Assignment | null;
  go: (v: View) => void;
  openQuestion: (id: string) => void;
  setAttempt: (id: string, patch: Partial<Attempt>) => void;
  recordResult: (id: string, result: GradeResult) => void;
  addQuestion: (q: Question) => void;
  deleteQuestion: (id: string) => void;
  setFlashcard: (id: string, v: "known" | "review" | null) => void;
  setSim: (s: SimState | null | ((prev: SimState | null) => SimState | null)) => void;
  applySkills: (skills: Partial<Record<SkillId, number>>) => void;
  importData: (d: unknown) => boolean;
  resetAll: () => void;
  ai: AiConfig | null;
  setAi: (c: AiConfig | null) => void;
  toast: (text: string, kind?: Toast["kind"]) => void;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  closeAssignment: () => void;
  setProfile: (p: Profile) => void;
  setShowAll: (v: boolean) => void;
  toggleStudy: (id: string) => void;
  recordExercise: (id: string, ok: boolean) => void;
  toggleBookmark: (id: string) => void;
  addGenerated: (list: Exercise[]) => void;
  rateCard: (id: string, level: CardLevel) => void;
  addGeneratedCards: (list: Flashcard[]) => void;
  /** Subjects to filter by, or null when showing everything */
  filterSubjects: string[] | null;
  /** current address path, e.g. "/archive/history/2026-summer/22381" */
  path: string;
  /** go to an address inside the app without reloading */
  goTo: (url: string, replace?: boolean) => void;
  /** combine data loaded from the user's account with what is on this device */
  mergeRemote: (raw: unknown) => void;
}

/** Account data + device data → one copy (nothing the student did is thrown away) */
export function mergeData(local: Data, remote: Partial<Data>): Data {
  const attempts = { ...(remote.attempts ?? {}) };
  for (const [id, a] of Object.entries(local.attempts)) {
    const other = attempts[id];
    if (!other || (a.updatedAt ?? 0) >= (other.updatedAt ?? 0)) {
      attempts[id] = { ...a, bestScore: Math.max(a.bestScore ?? 0, other?.bestScore ?? 0) || a.bestScore };
    } else {
      attempts[id] = { ...other, bestScore: Math.max(a.bestScore ?? 0, other.bestScore ?? 0) || other.bestScore };
    }
  }
  const known = new Set(local.customQuestions.map((q) => q.id));
  const remoteQuestions = Array.isArray(remote.customQuestions) ? remote.customQuestions.filter((q) => isQuestion(q) && !known.has(q.id)) : [];
  const hasSkills = (d: Partial<Data>) => !!d.skills && Object.keys(d.skills).length > 0;
  const skillsFrom = hasSkills(remote) ? remote : local;
  return {
    ...local,
    attempts,
    customQuestions: [...local.customQuestions, ...remoteQuestions],
    skills: skillsFrom.skills ?? {},
    skillSamples: skillsFrom.skillSamples ?? {},
    flashcards: { ...(remote.flashcards ?? {}), ...local.flashcards },
    sim: local.sim ?? remote.sim ?? null,
    profile: local.profile ?? remote.profile,
    showAll: local.showAll ?? remote.showAll,
    studyDone: { ...(remote.studyDone ?? {}), ...(local.studyDone ?? {}) },
    practice: mergePractice(local.practice, remote.practice),
  };
}

function mergePractice(local?: PracticeState, remote?: PracticeState): PracticeState | undefined {
  if (!local && !remote) return undefined;
  const a = local ?? EMPTY_PRACTICE;
  const b = remote ?? EMPTY_PRACTICE;
  const results = { ...(b.results ?? {}) };
  for (const [id, r] of Object.entries(a.results ?? {})) {
    if (!results[id] || r.at >= results[id].at) results[id] = r;
  }
  const known = new Set((a.generated ?? []).map((e) => e.id));
  const generated = [...(a.generated ?? []), ...(b.generated ?? []).filter((e) => e && typeof e.id === "string" && !known.has(e.id))];
  const cards = { ...(b.cards ?? {}) };
  for (const [id, r] of Object.entries(a.cards ?? {})) {
    if (!cards[id] || r.at >= cards[id].at) cards[id] = r;
  }
  const knownCards = new Set((a.generatedCards ?? []).map((c) => c.id));
  const generatedCards = [...(a.generatedCards ?? []), ...(b.generatedCards ?? []).filter((c) => c && typeof c.id === "string" && !knownCards.has(c.id))];
  return {
    results,
    bookmarks: { ...(b.bookmarks ?? {}), ...(a.bookmarks ?? {}) },
    generated: generated.slice(-MAX_GENERATED),
    cards,
    generatedCards: generatedCards.slice(-MAX_GENERATED),
  };
}

const StoreCtx = createContext<Ctx | null>(null);

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside provider");
  return c;
}

// URL-safe base64 for UTF-8 JSON (used by assignment links with custom questions)
export function encodePayload(obj: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodePayload<T>(s: string): T | null {
  try {
    const b = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b + "===".slice((b.length + 3) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    return null;
  }
}

function isQuestion(x: unknown): x is Question {
  const q = x as Question;
  return !!q && typeof q.id === "string" && typeof q.prompt === "string" && Array.isArray(q.rubric) && q.rubric.length > 0;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Data>(EMPTY);
  const [ready, setReady] = useState(false);
  const pathname = usePathname();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [ai, setAiState] = useState<AiConfig | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  // The server renders one shared shell for all screens, so the screen is read from
  // the address only after the browser has loaded (keeps server and browser HTML identical).
  const view = ready ? viewFromPath(pathname) : "home";
  const toastId = useRef(0);
  const assignmentQuery = useRef("");

  const toast = useCallback((text: string, kind: Toast["kind"] = "success") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-3), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  // Load from localStorage + read assignment link (one-time hydration from browser-only storage)
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    let loaded: Data = EMPTY;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) loaded = { ...EMPTY, ...JSON.parse(raw) };
      const aiRaw = localStorage.getItem(AI_KEY);
      if (aiRaw) setAiState(JSON.parse(aiRaw));
    } catch {
      /* corrupted storage – start fresh */
    }
    const params = new URLSearchParams(window.location.search);
    const here = viewFromPath(window.location.pathname);
    const openId = params.get("q");
    if (here === "workspace" && openId) setActiveId(openId);
    const assign = params.get("assign");
    if (assign) {
      const extra = params.get("q");
      if (extra) {
        const qs = decodePayload<Question[]>(extra);
        if (Array.isArray(qs)) {
          const known = new Set(loaded.customQuestions.map((q) => q.id));
          const fresh = qs.filter((q) => isQuestion(q) && !known.has(q.id)).map((q) => ({ ...q, custom: true }));
          loaded = { ...loaded, customQuestions: [...loaded.customQuestions, ...fresh] };
        }
      }
      assignmentQuery.current = window.location.search;
      const ids = assign.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 5);
      // the shell moves a signed-in student from "/?assign=…" to /assignment (see App.tsx)
      setAssignment({ ids, title: params.get("t") ?? undefined });
    } else if (here === "assignment") {
      navigate(VIEW_PATHS.dashboard, true);
    }
    setData(loaded);
    setReady(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage full */
    }
  }, [data, ready]);

  const questions = useMemo(() => [...QUESTIONS, ...data.customQuestions], [data.customQuestions]);

  const go = useCallback(
    (v: View) => {
      let url = VIEW_PATHS[v];
      if (v === "workspace" && activeId) url += `?q=${encodeURIComponent(activeId)}`;
      // keep the assignment in the URL so a refresh (or sharing the address) keeps it
      if (v === "assignment") url += assignmentQuery.current;
      navigate(url);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [activeId],
  );
  const openQuestion = useCallback((id: string) => {
    setActiveId(id);
    navigate(`${VIEW_PATHS.workspace}?q=${encodeURIComponent(id)}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // back / forward between two questions: follow the ?q= in the address
  useEffect(() => {
    const onPop = () => {
      const q = new URLSearchParams(window.location.search).get("q");
      if (viewFromPath(window.location.pathname) === "workspace" && q) setActiveId(q);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const setAttempt = useCallback((id: string, patch: Partial<Attempt>) => {
    setData((d) => {
      const prev = d.attempts[id] ?? { answer: emptyAnswer(), highlights: [], updatedAt: Date.now() };
      return { ...d, attempts: { ...d.attempts, [id]: { ...prev, ...patch, updatedAt: Date.now() } } };
    });
  }, []);

  const applySkillsTo = (d: Data, skills: Partial<Record<SkillId, number>>): Data => {
    const next = { ...d.skills };
    const samples = { ...d.skillSamples };
    for (const [k, v] of Object.entries(skills)) {
      if (v == null) continue;
      const id = k as SkillId;
      const old = next[id];
      next[id] = old == null ? v : Math.round(old * 0.6 + v * 0.4);
      samples[id] = (samples[id] ?? 0) + 1;
    }
    return { ...d, skills: next, skillSamples: samples };
  };

  const recordResult = useCallback((id: string, result: GradeResult) => {
    setData((d) => {
      const prev = d.attempts[id] ?? { answer: emptyAnswer(), highlights: [], updatedAt: Date.now() };
      const withAttempt: Data = {
        ...d,
        attempts: {
          ...d.attempts,
          [id]: { ...prev, result, bestScore: Math.max(prev.bestScore ?? 0, result.score), updatedAt: Date.now() },
        },
      };
      return applySkillsTo(withAttempt, result.skills);
    });
  }, []);

  const applySkills = useCallback((skills: Partial<Record<SkillId, number>>) => {
    setData((d) => applySkillsTo(d, skills));
  }, []);

  const addQuestion = useCallback((q: Question) => {
    setData((d) => ({ ...d, customQuestions: [...d.customQuestions, { ...q, custom: true }] }));
  }, []);
  const deleteQuestion = useCallback((id: string) => {
    setData((d) => {
      const attempts = { ...d.attempts };
      delete attempts[id];
      return { ...d, customQuestions: d.customQuestions.filter((q) => q.id !== id), attempts };
    });
  }, []);

  const setFlashcard = useCallback((id: string, v: "known" | "review" | null) => {
    setData((d) => {
      const f = { ...d.flashcards };
      if (v) f[id] = v;
      else delete f[id];
      return { ...d, flashcards: f };
    });
  }, []);

  const setSim = useCallback((s: SimState | null | ((prev: SimState | null) => SimState | null)) => {
    setData((d) => ({ ...d, sim: typeof s === "function" ? s(d.sim) : s }));
  }, []);

  const importData = useCallback((raw: unknown) => {
    const d = raw as Partial<Data>;
    if (!d || typeof d !== "object" || d.version !== 1 || typeof d.attempts !== "object") return false;
    const { space: _space, ...rest } = d as Partial<Data> & { space?: unknown };
    void _space;
    setData({
      ...EMPTY,
      ...rest,
      customQuestions: Array.isArray(d.customQuestions) ? d.customQuestions.filter(isQuestion) : [],
    } as Data);
    return true;
  }, []);

  const resetAll = useCallback(() => setData(EMPTY), []);

  const setAi = useCallback((c: AiConfig | null) => {
    setAiState(c);
    if (c) localStorage.setItem(AI_KEY, JSON.stringify(c));
    else localStorage.removeItem(AI_KEY);
  }, []);

  const closeAssignment = useCallback(() => {
    setAssignment(null);
    assignmentQuery.current = "";
    navigate(VIEW_PATHS.dashboard, true);
  }, []);

  const goTo = useCallback((url: string, replace = false) => {
    navigate(url, replace);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  const mergeRemote = useCallback((raw: unknown) => {
    const remote = raw as Partial<Data> | null;
    if (!remote || typeof remote !== "object" || remote.version !== 1) return;
    setData((local) => mergeData(local, remote));
  }, []);

  const setProfile = useCallback((p: Profile) => setData((d) => ({ ...d, profile: p })), []);
  const setShowAll = useCallback((v: boolean) => setData((d) => ({ ...d, showAll: v })), []);
  const toggleStudy = useCallback(
    (id: string) =>
      setData((d) => {
        const done = { ...(d.studyDone ?? {}) };
        if (done[id]) delete done[id];
        else done[id] = true;
        return { ...d, studyDone: done };
      }),
    [],
  );
  const recordExercise = useCallback((id: string, ok: boolean) => {
    setData((d) => {
      const p = d.practice ?? EMPTY_PRACTICE;
      return { ...d, practice: { ...p, results: { ...p.results, [id]: { ok, n: (p.results[id]?.n ?? 0) + 1, at: Date.now() } } } };
    });
  }, []);
  const toggleBookmark = useCallback((id: string) => {
    setData((d) => {
      const p = d.practice ?? EMPTY_PRACTICE;
      const bookmarks = { ...p.bookmarks };
      if (bookmarks[id]) delete bookmarks[id];
      else bookmarks[id] = true;
      return { ...d, practice: { ...p, bookmarks } };
    });
  }, []);
  const addGenerated = useCallback((list: Exercise[]) => {
    setData((d) => {
      const p = d.practice ?? EMPTY_PRACTICE;
      return { ...d, practice: { ...p, generated: [...p.generated, ...list].slice(-MAX_GENERATED) } };
    });
  }, []);
  const rateCard = useCallback((id: string, level: CardLevel) => {
    setData((d) => {
      const p = d.practice ?? EMPTY_PRACTICE;
      return { ...d, practice: { ...p, cards: { ...(p.cards ?? {}), [id]: { level, n: (p.cards?.[id]?.n ?? 0) + 1, at: Date.now() } } } };
    });
  }, []);
  const addGeneratedCards = useCallback((list: Flashcard[]) => {
    setData((d) => {
      const p = d.practice ?? EMPTY_PRACTICE;
      return { ...d, practice: { ...p, generatedCards: [...(p.generatedCards ?? []), ...list].slice(-MAX_GENERATED) } };
    });
  }, []);
  const filterSubjects = useMemo(
    () => (data.profile && !data.showAll && data.profile.subjects.length ? [...data.profile.subjects] : null),
    [data.profile, data.showAll],
  );

  const value: Ctx = {
    data,
    ready,
    questions,
    view,
    activeId,
    assignment,
    go,
    openQuestion,
    setAttempt,
    recordResult,
    addQuestion,
    deleteQuestion,
    setFlashcard,
    setSim,
    applySkills,
    importData,
    resetAll,
    ai,
    setAi,
    toast,
    toasts,
    dismissToast,
    closeAssignment,
    setProfile,
    setShowAll,
    toggleStudy,
    recordExercise,
    toggleBookmark,
    addGenerated,
    rateCard,
    addGeneratedCards,
    filterSubjects,
    path: ready ? pathname : "/",
    goTo,
    mergeRemote,
  };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

/** Question targeting the weakest micro-skill (unsolved first) */
export function pickFocusQuestion(questions: Question[], data: Data): { q: Question; skill: SkillId } {
  const order: SkillId[] = ["concept", "theory", "evidence", "analysis", "structure"];
  const val = (s: SkillId) => data.skills[s] ?? 50;
  // structure is trained by every question; prefer a rubric skill when tied
  const weakest = [...order].sort((a, b) => val(a) - val(b) || (a === "structure" ? 1 : b === "structure" ? -1 : 0))[0];
  const target: SkillId = weakest === "structure" ? [...order].filter((s) => s !== "structure").sort((a, b) => val(a) - val(b))[0] : weakest;
  const scored = questions
    .map((q) => {
      const weight = q.rubric.filter((r) => r.skill === target).reduce((s, r) => s + r.points, 0);
      const best = data.attempts[q.id]?.bestScore ?? -1;
      return { q, weight, best };
    })
    .filter((x) => x.weight > 0)
    .sort((a, b) => (a.best >= 90 ? 1 : 0) - (b.best >= 90 ? 1 : 0) || b.weight - a.weight || a.best - b.best);
  const pool = scored.slice(0, 3);
  const pick = pool[Math.floor(Math.random() * pool.length)]?.q ?? questions[0];
  return { q: pick, skill: weakest };
}
