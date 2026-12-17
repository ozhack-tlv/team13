"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { Subject } from "@/data/gmasterData";
import type { StepStatus } from "@/lib/gm/grader";

// one neutral style for every subject: the accent color is kept for actions
const NEUTRAL = { chip: "border border-line bg-paper text-ink", dot: "bg-muted", soft: "bg-paper" };
export const SUBJECT_STYLE: Record<Subject, { chip: string; dot: string; soft: string }> = {
  מתמטיקה: NEUTRAL,
  אנגלית: NEUTRAL,
  פיזיקה: NEUTRAL,
  כימיה: NEUTRAL,
  ביולוגיה: NEUTRAL,
  אזרחות: NEUTRAL,
  היסטוריה: NEUTRAL,
  ספרות: NEUTRAL,
  "תנ״ך": NEUTRAL,
  לשון: NEUTRAL,
};

export function SubjectChip({ subject }: { subject: Subject }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${SUBJECT_STYLE[subject].chip}`}>
      <span className={`size-1.5 rounded-full ${SUBJECT_STYLE[subject].dot}`} />
      {subject}
    </span>
  );
}

/** The Memukad mark: a target */
export function Mark() {
  return (
    <span className="grid size-8 place-items-center rounded-lg bg-brand" aria-hidden>
      <span className="grid size-4 place-items-center rounded-full border-2 border-white">
        <span className="size-1 rounded-full bg-white" />
      </span>
    </span>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <Mark />
      <span className="text-xl font-bold">ממוקד</span>
    </span>
  );
}

export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md border border-line bg-white px-2 py-0.5 text-xs text-muted">{children}</span>;
}

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 font-semibold text-white transition hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50",
  secondary:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-card px-4 py-2.5 font-semibold text-ink transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50",
  ghost:
    "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-muted transition hover:bg-brand-soft hover:text-brand",
  marker:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-brand-soft px-4 py-2.5 font-semibold text-brand transition hover:bg-marker-soft",
};

export const input =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-ink outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/15";

export function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`rounded-xl border border-line bg-card ${className}`}>{children}</div>;
}

export function scoreColor(score: number) {
  if (score >= 85) return "text-ok";
  if (score >= 60) return "text-warn";
  return "text-bad";
}
export function barColor(score: number) {
  if (score >= 85) return "bg-ok";
  if (score >= 60) return "bg-warn";
  return "bg-bad";
}

export function ScoreRing({ score, size = 112, label = "ציון" }: { score: number; size?: number; label?: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const stroke = score >= 85 ? "var(--color-ok)" : score >= 60 ? "var(--color-warn)" : "var(--color-bad)";
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-line)" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          style={{ transition: "stroke-dashoffset 0.9s ease-out" }}
        />
      </svg>
      <div className="text-center">
        <div className={`font-display text-3xl font-bold ${scoreColor(score)}`}>{score}</div>
        <div className="text-xs text-muted">{label}</div>
      </div>
    </div>
  );
}

export function ProgressBar({ value, className = "" }: { value: number | null | undefined; className?: string }) {
  const v = value ?? 0;
  return (
    <div className={`h-2.5 overflow-hidden rounded-full bg-line/70 ${className}`}>
      <div
        className={`h-full rounded-full ${value == null ? "bg-muted/30" : barColor(v)}`}
        style={{ width: `${value == null || v <= 0 ? 0 : Math.max(3, v)}%`, transition: "width 0.8s ease-out" }}
      />
    </div>
  );
}

export const STATUS_ICON: Record<StepStatus, string> = { ok: "✅", partial: "⚠️", miss: "❌" };
export const STATUS_STYLE: Record<StepStatus, string> = {
  ok: "border-ok/25 bg-green-50",
  partial: "border-warn/30 bg-amber-50",
  miss: "border-bad/25 bg-red-50",
};

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/30 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`gm-pop max-h-[90vh] w-full overflow-y-auto rounded-xl border border-line bg-card p-6 shadow-lg ${wide ? "max-w-2xl" : "max-w-lg"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-paper" aria-label="סגירה">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function SectionTitle({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  return (
    <div className="mb-6">
      {kicker && <p className="mb-1 text-sm font-semibold text-muted">{kicker}</p>}
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      {sub && <p className="mt-1 text-muted">{sub}</p>}
    </div>
  );
}
