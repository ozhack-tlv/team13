"use client";

import { Layers, ListChecks, Presentation, X } from "lucide-react";
import { useStore } from "@/lib/gm/store";
import { btn } from "./ui";

export type StudioGen = "cards" | "quiz" | "slides";
export interface StudioPick {
  /** source ids as the studio knows them: "file:<id>" or "exam:<id>" */
  ids: string[];
  gen: StudioGen;
}
export const STUDIO_PICK_KEY = "memukad:studio:pick";

const ACTIONS: [StudioGen, string, React.ElementType][] = [
  ["cards", "כרטיסיות", Layers],
  ["quiz", "בוחן", ListChecks],
  ["slides", "מצגת", Presentation],
];

/**
 * Action bar that appears while items are selected in the archive or in the personal space.
 * Choosing an action opens the studio with exactly these items and starts creating.
 */
export function StudioBar({ ids, onClear }: { ids: string[]; onClear: () => void }) {
  const { go } = useStore();
  if (!ids.length) return null;
  const start = (gen: StudioGen) => {
    sessionStorage.setItem(STUDIO_PICK_KEY, JSON.stringify({ ids, gen } satisfies StudioPick));
    go("studio");
  };
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[72px] z-30 px-4 lg:bottom-6 lg:ps-24">
      <div
        role="toolbar"
        aria-label="יצירת חומרי למידה מהפריטים שנבחרו"
        className="gm-pop pointer-events-auto mx-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 shadow-lg"
      >
        <span className="text-sm font-semibold">
          נבחרו <span className="font-mono">{ids.length}</span> · ליצור מהם:
        </span>
        {ACTIONS.map(([gen, label, Icon]) => (
          <button key={gen} onClick={() => start(gen)} className={`${btn.secondary} px-3 py-1.5 text-sm`}>
            <Icon className="size-4" /> {label}
          </button>
        ))}
        <button onClick={onClear} className="rounded-lg p-1.5 text-muted hover:bg-paper hover:text-ink" aria-label="ביטול הבחירה">
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
