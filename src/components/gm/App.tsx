"use client";

import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Database,
  GraduationCap,
  Home,
  Info,
  Library,
  Map as MapIcon,
  PenLine,
  Sparkles,
  Timer,
  XCircle,
} from "lucide-react";
import { useState } from "react";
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

const NAV: { id: View; label: string; short: string; icon: React.ElementType }[] = [
  { id: "home", label: "ראשי", short: "ראשי", icon: Home },
  { id: "bank", label: "מאגר שאלות", short: "מאגר", icon: Library },
  { id: "workspace", label: "סביבת פתרון", short: "פתרון", icon: PenLine },
  { id: "mastery", label: "מפת שליטה", short: "שליטה", icon: MapIcon },
  { id: "study", label: "סיכומים ומושגון", short: "מושגון", icon: BookOpen },
  { id: "sim", label: "מתכונת", short: "מתכונת", icon: Timer },
  { id: "teacher", label: "מצב מורה", short: "מורה", icon: GraduationCap },
];

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2" aria-label="gmaster – לדף הראשי">
      <span className="relative grid size-9 place-items-center rounded-xl bg-brand font-display text-xl font-bold text-white">
        <span className="absolute inset-x-1.5 bottom-2 h-2 rounded-sm bg-marker" />
        <span className="relative -mt-1">g</span>
      </span>
      <span className="text-start leading-tight">
        <span dir="ltr" className="block font-display text-lg font-bold tracking-tight">
          gmaster
        </span>
        <span className="block text-[11px] text-muted">ג׳י מאסטר</span>
      </span>
    </button>
  );
}

function Shell() {
  const { view, go, ready, ai, toasts, dismissToast, assignment } = useStore();
  const [aiOpen, setAiOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Logo onClick={() => go("home")} />
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="ניווט ראשי">
            {NAV.map((n) => (
              <button
                key={n.id}
                onClick={() => go(n.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  view === n.id ? "bg-brand text-white" : "text-muted hover:bg-brand-soft hover:text-brand"
                }`}
              >
                <n.icon className="size-4" />
                {n.label}
              </button>
            ))}
            {assignment && (
              <button
                onClick={() => go("assignment")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  view === "assignment" ? "bg-marker text-ink" : "text-ink hover:bg-marker-soft"
                }`}
              >
                <ClipboardList className="size-4" />
                משימה
              </button>
            )}
          </nav>
          <div className="flex items-center gap-1">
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
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                view === n.id ? "bg-brand text-white" : "bg-white text-muted"
              }`}
            >
              <n.icon className="size-4" />
              <span className="sm:hidden">{n.short}</span>
              <span className="hidden sm:inline">{n.label}</span>
            </button>
          ))}
          {assignment && (
            <button
              onClick={() => go("assignment")}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${
                view === "assignment" ? "bg-marker text-ink" : "bg-marker-soft text-ink"
              }`}
            >
              <ClipboardList className="size-4" />
              משימה
            </button>
          )}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-8">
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
          </div>
        )}
      </main>

      <footer className="border-t border-line py-6 text-center text-sm text-muted">
        <span dir="ltr" className="font-display font-semibold text-ink">
          gmaster
        </span>{" "}
        · תרגול חכם לבגרות במקצועות רבי-מלל · ההתקדמות נשמרת במכשיר שלכם בלבד
      </footer>

      <AiModal open={aiOpen} onClose={() => setAiOpen(false)} />
      <DataModal open={dataOpen} onClose={() => setDataOpen(false)} />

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
      <Shell />
    </StoreProvider>
  );
}
