"use client";

import {
  Archive as ArchiveIcon,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Database,
  FolderOpen,
  GraduationCap,
  Home,
  Info,
  Layers,
  Library,
  Map as MapIcon,
  PenLine,
  Settings as SettingsIcon,
  Sparkles,
  Timer,
  UserRound,
  XCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { classLabel } from "@/lib/gm/profile";
import { StoreProvider, useStore, type View } from "@/lib/gm/store";
import { AiModal, DataModal } from "./Modals";
import { Landing } from "./Landing";
import { QuestionBank } from "./QuestionBank";
import { Workspace } from "./Workspace";
import { Mastery } from "./Mastery";
import { Study } from "./Study";
import { Simulation } from "./Simulation";
import { Teacher } from "./Teacher";
import { AssignmentView } from "./AssignmentView";
import { ProfileModal } from "./Profile";
import { AccountButton, AccountProvider, useAccount } from "./Account";
import { Settings } from "./Settings";
import { Schedule } from "./Schedule";
import { Archive } from "./Archive";
import { MySpace } from "./MySpace";
import { Studio } from "./Studio";

interface NavItem {
  id: View;
  label: string;
  short: string;
  icon: React.ElementType;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "תרגול",
    items: [
      { id: "home", label: "ראשי", short: "ראשי", icon: Home },
      { id: "bank", label: "מאגר שאלות", short: "מאגר", icon: Library },
      { id: "workspace", label: "סביבת פתרון", short: "פתרון", icon: PenLine },
      { id: "sim", label: "מתכונת", short: "מתכונת", icon: Timer },
      { id: "mastery", label: "מפת שליטה", short: "שליטה", icon: MapIcon },
    ],
  },
  {
    title: "חומרי לימוד",
    items: [
      { id: "study", label: "סיכומים ומושגון", short: "מושגון", icon: BookOpen },
      { id: "archive", label: "ארכיון בגרויות", short: "ארכיון", icon: ArchiveIcon },
      { id: "space", label: "המרחב האישי", short: "המרחב", icon: FolderOpen },
      { id: "studio", label: "סטודיו למידה", short: "סטודיו", icon: Layers },
    ],
  },
  {
    title: "בית הספר",
    items: [
      { id: "schedule", label: "מערכת ותוכנית למידה", short: "מערכת", icon: CalendarDays },
      { id: "teacher", label: "מצב מורה", short: "מורה", icon: GraduationCap },
      { id: "settings", label: "הגדרות", short: "הגדרות", icon: SettingsIcon },
    ],
  },
];
const NAV = NAV_GROUPS.flatMap((g) => g.items);

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2.5" aria-label="gmaster – לדף הראשי">
      <span className="relative grid size-10 place-items-center rounded-full bg-brand text-white">
        <span className="absolute -end-0.5 -top-0.5 size-3.5 rounded-full bg-marker ring-2 ring-paper" />
        <span dir="ltr" className="-mt-1 font-display text-2xl font-bold italic">
          g
        </span>
      </span>
      <span className="text-start leading-none">
        <span dir="ltr" className="block font-display text-xl font-bold tracking-tight">
          g<span className="text-brand">·</span>master
        </span>
        <span className="mt-0.5 block text-[11px] text-muted">לומדים לכתוב תשובה מלאה</span>
      </span>
    </button>
  );
}

function Shell() {
  const { view, go, ready, ai, toasts, dismissToast, assignment, data, setProfileOpen } = useStore();
  const [aiOpen, setAiOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const onboarded = useRef(false);

  // first visit: open the profile onboarding once.
  // For a signed-in user we first wait for the account's data, which may already hold a profile.
  const account = useAccount();
  const accountLoading = account.pending || (!!account.user && (account.sync === "off" || account.sync === "loading"));
  useEffect(() => {
    if (!ready || accountLoading || onboarded.current) return;
    onboarded.current = true;
    if (!data.profile && view !== "assignment" && view !== "settings") setProfileOpen(true);
  }, [ready, accountLoading, data.profile, view, setProfileOpen]);

  // moving between screens does not load a new page, so keep the tab title in sync
  useEffect(() => {
    if (!ready) return;
    const label = view === "assignment" ? "משימה מהמורה" : NAV.find((n) => n.id === view)?.label;
    document.title = view === "home" || !label ? "gmaster | תרגול חכם לבגרות במקצועות רבי-מלל" : `${label} · gmaster`;
  }, [ready, view]);

  const navBtn = (n: NavItem, compact: boolean) => (
    <button
      key={n.id}
      onClick={() => go(n.id)}
      aria-current={ready && view === n.id ? "page" : undefined}
      className={
        compact
          ? `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition ${ready && view === n.id ? "bg-ink text-paper" : "bg-card text-muted"}`
          : `flex w-full items-center gap-2.5 rounded-full px-3.5 py-2 text-start text-sm font-semibold transition ${
              ready && view === n.id ? "bg-ink text-paper" : "text-muted hover:bg-brand-soft hover:text-brand"
            }`
      }
    >
      <n.icon className="size-4 shrink-0" />
      {compact ? (
        <>
          <span className="sm:hidden">{n.short}</span>
          <span className="hidden sm:inline">{n.label}</span>
        </>
      ) : (
        n.label
      )}
    </button>
  );

  const assignmentBtn = (compact: boolean) =>
    assignment && (
      <button
        onClick={() => go("assignment")}
        className={
          compact
            ? `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${view === "assignment" ? "bg-marker text-ink" : "bg-marker-soft text-ink"}`
            : `flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold ${view === "assignment" ? "bg-marker text-ink" : "bg-marker-soft text-ink hover:brightness-95"}`
        }
      >
        <ClipboardList className="size-4" />
        משימה מהמורה
      </button>
    );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3">
          <Logo onClick={() => go("home")} />
          <div className="flex items-center gap-1">
            <button
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-muted transition hover:bg-brand-soft hover:text-brand"
              title="פרופיל והגדרות"
            >
              <UserRound className="size-4" />
              {data.profile ? (
                <>
                  <span className="hidden max-w-28 truncate md:inline">{data.profile.name}</span>
                  <span className="rounded-full bg-marker px-2 py-0.5 text-xs font-bold text-ink">{classLabel(data.profile)}</span>
                </>
              ) : (
                <span className="hidden sm:inline">פרופיל והגדרות</span>
              )}
            </button>
            <AccountButton />
            <button
              onClick={() => setAiOpen(true)}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition ${
                ai ? "bg-green-50 text-ok" : "text-muted hover:bg-brand-soft hover:text-brand"
              }`}
              title="חיבור AI אמיתי (אופציונלי)"
            >
              <Sparkles className="size-4" />
              <span className="hidden sm:inline">{ai ? "AI מחובר" : "חיבור AI"}</span>
            </button>
            <button
              onClick={() => setDataOpen(true)}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-muted transition hover:bg-brand-soft hover:text-brand"
              title="ייצוא / ייבוא נתונים"
            >
              <Database className="size-4" />
              <span className="hidden sm:inline">גיבוי</span>
            </button>
          </div>
        </div>
        {/* tablet / mobile nav */}
        <nav className="no-scrollbar flex gap-1 overflow-x-auto border-t border-line px-3 py-2 xl:hidden" aria-label="ניווט">
          {NAV.map((n) => navBtn(n, true))}
          {assignmentBtn(true)}
        </nav>
      </header>

      <div className="mx-auto flex w-full max-w-[1400px] flex-1 gap-6 px-4">
        <aside className="sticky top-[73px] hidden h-[calc(100vh-73px)] w-56 shrink-0 overflow-y-auto py-6 xl:block" aria-label="ניווט ראשי">
          {assignment && <div className="mb-4">{assignmentBtn(false)}</div>}
          {NAV_GROUPS.map((g) => (
            <div key={g.title} className="mb-5">
              <p className="mb-1.5 px-3 text-xs font-bold tracking-wide text-muted/80">{g.title}</p>
              <div className="flex flex-col gap-0.5">{g.items.map((n) => navBtn(n, false))}</div>
            </div>
          ))}
        </aside>

      <main className="min-w-0 flex-1 py-6 sm:py-8">
        {!ready ? (
          <div className="grid h-64 place-items-center text-muted">טוען…</div>
        ) : (
          <div key={view} className="gm-enter">
            {view === "home" && <Landing />}
            {view === "bank" && <QuestionBank />}
            {view === "workspace" && <Workspace onOpenAi={() => setAiOpen(true)} />}
            {view === "mastery" && <Mastery />}
            {view === "study" && <Study />}
            {view === "sim" && <Simulation />}
            {view === "teacher" && <Teacher />}
            {view === "assignment" && <AssignmentView />}
            {view === "schedule" && <Schedule />}
            {view === "archive" && <Archive />}
            {view === "space" && <MySpace />}
            {view === "studio" && <Studio />}
            {view === "settings" && <Settings />}
          </div>
        )}
      </main>
      </div>

      <footer className="border-t border-line py-6 text-center text-sm text-muted">
        <span dir="ltr" className="font-display font-semibold text-ink">
          gmaster
        </span>{" "}
        · תרגול חכם לבגרות במקצועות רבי-מלל · ההתקדמות נשמרת במכשיר שלכם בלבד
      </footer>

      <AiModal open={aiOpen} onClose={() => setAiOpen(false)} />
      <DataModal open={dataOpen} onClose={() => setDataOpen(false)} />
      <ProfileModal />

      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <button
            key={t.id}
            onClick={() => dismissToast(t.id)}
            className="gm-pop pointer-events-auto flex max-w-md items-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white shadow-xl"
          >
            {t.kind === "success" && <CheckCircle2 className="size-4 shrink-0 text-green-400" />}
            {t.kind === "error" && <XCircle className="size-4 shrink-0 text-red-400" />}
            {t.kind === "info" && <Info className="size-4 shrink-0 text-marker" />}
            {t.text}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function GmasterApp() {
  return (
    <StoreProvider>
      <AccountProvider>
        <Shell />
      </AccountProvider>
    </StoreProvider>
  );
}
