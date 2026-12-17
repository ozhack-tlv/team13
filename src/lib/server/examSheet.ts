import "server-only";
import type { CalendarEvent, CalendarKind, ExamCalendar } from "@/lib/gm/schoolTypes";

// Reads the school's public exam calendar (Google Sheet, one tab per grade) via CSV export.

export const SHEET_ID = "1XoUWikdGUVNw0TyxCWuSI_QQLGw_XLBvWdsVgMM9Kc8";
export const SHEET_GIDS: Record<string, string> = { י: "390297354", יא: "635242861", יב: "95514795" };
export const sheetCsvUrl = (grade: string) =>
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${SHEET_GIDS[grade]}`;

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const norm = (s: string) => s.replace(/['"״׳\s]/g, "");

function kindOf(text: string): CalendarKind | null {
  if (/^סוף שבוע$/.test(text.trim())) return null;
  if (/הגש/.test(text)) return "submission";
  if (/מבחן|בגרות|מתכונת|בוחן|סימולציה|מבדק/.test(text)) return "exam";
  if (/חופשה|חופשת|ערב חג|^חג /.test(text)) return "holiday";
  return "event";
}

/** Class mentioned inside free text, e.g. "יא3", "יא״3", "י'3" */
function classInText(text: string, grade: string): string | null {
  const re = new RegExp(`${grade}\\s*['"״׳]?\\s*(\\d{1,2})(?!\\d)`);
  const m = norm(text).match(new RegExp(`${grade}(\\d{1,2})`)) ?? text.match(re);
  return m ? `${grade}${m[1]}` : null;
}

export function parseExamSheet(csv: string, grade: string, classNum: number): Omit<ExamCalendar, "source" | "fetchedAt"> {
  const rows = parseCsv(csv);
  const title = rows.find((r) => r.some((c) => c.trim()))?.find((c) => c.trim())?.trim() ?? "לוח מבחנים";
  const headerIdx = rows.findIndex((r) => r[0]?.trim() === "תאריך");
  if (headerIdx < 0) return { title, events: [] };
  const header = rows[headerIdx].map((h) => h.trim());
  const classCols: { idx: number; label: string }[] = [];
  header.forEach((h, i) => {
    const n = norm(h);
    if (new RegExp(`^${grade}\\d{1,2}$`).test(n)) classCols.push({ idx: i, label: n });
  });
  const lastClassIdx = classCols.length ? classCols[classCols.length - 1].idx : 1;
  const eventCol = lastClassIdx + 1;
  const noteCol = lastClassIdx + 2;
  const myClass = `${grade}${classNum}`;
  const events: CalendarEvent[] = [];

  for (const r of rows.slice(headerIdx + 1)) {
    const dm = r[0]?.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!dm) continue;
    const date = `${dm[3]}-${dm[2].padStart(2, "0")}-${dm[1].padStart(2, "0")}`;
    const day = r[1]?.trim() ?? "";
    const note = r[noteCol]?.trim() || undefined;
    const filled = classCols.filter((c) => r[c.idx]?.trim());
    const onlyFirst = filled.length === 1 && filled[0].idx === classCols[0]?.idx;
    const allSame = filled.length === classCols.length && filled.every((c) => r[c.idx].trim() === r[filled[0].idx].trim());
    const seen = new Set<string>();
    for (const c of filled) {
      const text = r[c.idx].trim();
      const kind = kindOf(text);
      if (!kind || seen.has(text)) continue;
      // a value only in the first class column (merged cell) or identical in all columns = whole grade
      const mentioned = classInText(text, grade);
      const scope = mentioned ?? (onlyFirst || allSame ? "grade" : c.label);
      if (scope !== "grade" && scope !== myClass) continue;
      seen.add(text);
      events.push({ date, day, text, kind, scope, note });
    }
    const ev = r[eventCol]?.trim();
    if (ev) {
      const kind = kindOf(ev);
      const scope = classInText(ev, grade) ?? "grade";
      if (kind && (scope === "grade" || scope === myClass)) events.push({ date, day, text: ev, kind, scope, note });
    }
  }
  return { title, events };
}
