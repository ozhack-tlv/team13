"use client";

import {
  Archive as ArchiveIcon,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FolderOpen,
  GraduationCap,
  Info,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  PenLine,
  XCircle,
} from "lucide-react";
import { useEffect } from "react";
import { authClient } from "@/lib/auth/client";
import { StoreProvider, useStore, VIEW_PATHS, type View } from "@/lib/gm/store";
import { AccountProvider, useAccount, UserChip } from "./Account";
import { Archive } from "./Archive";
import { AssignmentView } from "./AssignmentView";
import { Dashboard } from "./Dashboard";
import { Landing } from "./Landing";
import { Mastery } from "./Mastery";
import { MySpace } from "./MySpace";
import { Practice } from "./Practice";
import { ProfileForm } from "./Profile";
import { QuestionBank } from "./QuestionBank";
import { Schedule } from "./Schedule";
import { Simulation } from "./Simulation";
import { Studio } from "./Studio";
import { Study } from "./Study";
import { Teacher } from "./Teacher";
import { btn, Card, Mark, Wordmark } from "./ui";
import { Workspace } from "./Workspace";

interface NavItem {
  id: View;
  label: string;
  icon: React.ElementType;
}

const NAV: NavItem[] = [
  { id: "dashboard", label: "לוח בקרה", icon: LayoutDashboard },
  { id: "schedule", label: "מערכת", icon: CalendarDays },
  { id: "archive", label: "בגרויות", icon: ArchiveIcon },
  { id: "space", label: "המרחב שלי", icon: FolderOpen },
  { id: "studio", label: "סטודיו", icon: Layers },
  { id: "practice", label: "תרגול", icon: PenLine },
];
const TEACHER_ITEM: NavItem = { id: "teacher", label: "מורים", icon: GraduationCap };
const ASSIGNMENT_ITEM: NavItem = { id: "assignment", label: "משימה", icon: ClipboardList };

// the practice screens share one rail item and a row of tabs
const PRACTICE: { id: View; label: string }[] = [
  { id: "practice", label: "תרגילים" },
  { id: "bank", label: "שאלות כתיבה" },
  { id: "sim", label: "מתכונת כתיבה" },
  { id: "mastery", label: "מפת שליטה" },
  { id: "study", label: "סיכומים ומושגון" },
];
const PRACTICE_VIEWS: View[] = ["practice", "bank", "workspace", "sim", "mastery", "study"];

const TITLES: Record<View, string> = {
  home: "",
  dashboard: "לוח בקרה",
  practice: "תרגול",
  schedule: "מערכת ותוכנית למידה",
  archive: "ארכיון בגרויות",
  space: "המרחב שלי",
  studio: "סטודיו למידה",
  bank: "שאלות כתיבה",
  workspace: "סביבת פתרון",
  sim: "מתכונת כתיבה",
  mastery: "מפת שליטה",
  study: "סיכומים ומושגון",
  teacher: "כלי מורים",
  assignment: "משימה מהמורה",
};

/** the assignment part of the address (a link a teacher shared), without anything else */
function assignmentQuery(): string {
  const from = new URLSearchParams(window.location.search);
  const keep = new URLSearchParams();
  for (const k of ["assign", "q", "t"]) {
    const v = from.get(k);
    if (v) keep.set(k, v);
  }
  const s = keep.toString();
  return s ? `?${s}` : "";
}

function Shell() {
  const { view, go, goTo, ready, assignment, data } = useStore();
  const { user, pending, sync, role } = useAccount();

  const booting = !ready || pending;
  const signedIn = !!user;
  // after sign-in we wait for the account's data (profile) and role before showing anything
  const accountLoading = signedIn && (sync === "off" || sync === "loading");
  const teacherBlocked = view === "teacher" && role !== "teacher";

  // Access rules in the browser (the server enforces the same in src/proxy.ts):
  // signed out → only the landing page; signed in → never the landing page; teacher tools → teachers only.
  useEffect(() => {
    if (booting) return;
    if (!signedIn) {
      if (view !== "home") goTo(view === "assignment" ? `/${assignmentQuery()}` : "/", true);
      return;
    }
    if (view === "home") goTo(assignment ? `${VIEW_PATHS.assignment}${assignmentQuery()}` : VIEW_PATHS.dashboard, true);
    else if (teacherBlocked && !accountLoading) goTo(VIEW_PATHS.dashboard, true);
  }, [booting, signedIn, view, assignment, teacherBlocked, accountLoading, goTo]);

  // moving between screens does not load a new page, so keep the tab title in sync
  useEffect(() => {
    if (booting) return;
    document.title = signedIn && TITLES[view] ? `${TITLES[view]} · ממוקד` : "ממוקד | כל מה שצריך לבגרות, במקום אחד";
  }, [booting, signedIn, view]);

  if (booting) return <Loading />;
  if (!signedIn) return <Landing />;
  if (accountLoading || view === "home" || teacherBlocked) return <Loading />;
  if (!data.profile) return <Onboarding name={user.name} />;

  const items = [...NAV, ...(role === "teacher" ? [TEACHER_ITEM] : []), ...(assignment ? [ASSIGNMENT_ITEM] : [])];
  const inPractice = PRACTICE_VIEWS.includes(view);
  const isActive = (id: View) => (id === "practice" ? inPractice : view === id);

  return (
    <div className="min-h-screen lg:ps-20">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-20 flex-col items-center gap-1 border-e border-line bg-card py-3 lg:flex" aria-label="ניווט ראשי">
        <button onClick={() => go("dashboard")} className="mb-3 rounded-lg p-1" aria-label="ממוקד – ללוח הבקרה">
          <Mark />
        </button>
        {items.map((n) => (
          <button
            key={n.id}
            onClick={() => go(n.id)}
            aria-current={isActive(n.id) ? "page" : undefined}
            className={`flex w-[68px] flex-col items-center gap-1 rounded-lg py-2 text-[11px] font-semibold transition ${
              isActive(n.id) ? "bg-brand-soft text-brand" : "text-muted hover:bg-paper hover:text-ink"
            }`}
          >
            <n.icon className="size-5" />
            {n.label}
          </button>
        ))}
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-card px-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="lg:hidden">
            <Mark />
          </span>
          <span className="truncate font-semibold">{TITLES[view]}</span>
        </div>
        <UserChip />
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pt-8 pb-28 sm:px-8 lg:pb-12">
        {inPractice && (
          <nav className="no-scrollbar mb-8 flex gap-1 overflow-x-auto border-b border-line" aria-label="תרגול">
            {PRACTICE.map((t) => {
              const on = view === t.id || (t.id === "bank" && view === "workspace");
              return (
                <button
                  key={t.id}
                  onClick={() => go(t.id)}
                  aria-current={on ? "page" : undefined}
                  className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-semibold transition ${on ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"}`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>
        )}
        <div key={view} className="gm-enter">
          {view === "dashboard" && <Dashboard />}
          {view === "schedule" && <Schedule />}
          {view === "archive" && <Archive />}
          {view === "space" && <MySpace />}
          {view === "studio" && <Studio />}
          {view === "practice" && <Practice />}
          {view === "bank" && <QuestionBank />}
          {view === "workspace" && <Workspace />}
          {view === "sim" && <Simulation />}
          {view === "mastery" && <Mastery />}
          {view === "study" && <Study />}
          {view === "assignment" && <AssignmentView />}
          {view === "teacher" && role === "teacher" && <Teacher />}
        </div>
      </main>

      <nav className="no-scrollbar fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t border-line bg-card lg:hidden" aria-label="ניווט">
        {items.map((n) => (
          <button
            key={n.id}
            onClick={() => go(n.id)}
            aria-current={isActive(n.id) ? "page" : undefined}
            className={`flex min-w-16 flex-1 flex-col items-center gap-0.5 px-1 py-2 text-[10px] font-semibold ${isActive(n.id) ? "text-brand" : "text-muted"}`}
          >
            <n.icon className="size-5" />
            {n.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function Loading() {
  return (
    <div className="grid min-h-screen place-items-center text-muted" role="status" aria-label="טוען">
      <Loader2 className="size-6 animate-spin" />
    </div>
  );
}

/** Shown once, right after sign-up: grade, class and subjects */
function Onboarding({ name }: { name: string }) {
  const { signOut } = useAccount();
  const { toast } = useStore();
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-6 px-4 py-10">
      <Wordmark />
      <div>
        <h1 className="text-2xl font-bold">כמה פרטים, וזה מוכן</h1>
        <p className="mt-1 text-muted">לפי השכבה, הכיתה והמקצועות נציג לכם את מערכת השעות ואת הבגרויות ששייכות לכם. אפשר לשנות אחר כך.</p>
      </div>
      <Card className="p-6">
        <ProfileForm
          defaultName={name}
          onSaved={(p) => {
            if (p.name !== name) authClient.updateUser({ name: p.name }).catch(() => toast("השם לא עודכן בחשבון", "error"));
          }}
        />
      </Card>
      <button onClick={signOut} className={`${btn.ghost} self-start`}>
        <LogOut className="size-4" /> התנתקות
      </button>
    </div>
  );
}

function Toasts() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-4" aria-live="polite">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => dismissToast(t.id)}
          className="gm-pop pointer-events-auto flex max-w-md items-center gap-2 rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white shadow-lg"
        >
          {t.kind === "success" && <CheckCircle2 className="size-4 shrink-0 text-green-400" />}
          {t.kind === "error" && <XCircle className="size-4 shrink-0 text-red-400" />}
          {t.kind === "info" && <Info className="size-4 shrink-0 text-marker" />}
          {t.text}
        </button>
      ))}
    </div>
  );
}

export default function GmasterApp() {
  return (
    <StoreProvider>
      <AccountProvider>
        <Shell />
        <Toasts />
      </AccountProvider>
    </StoreProvider>
  );
}
