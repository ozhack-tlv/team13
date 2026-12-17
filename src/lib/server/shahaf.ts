import "server-only";
import type { TTCell, TTChange, TTChangeKind, Timetable } from "@/lib/gm/schoolTypes";

// Scraper for the public Tichon Oz timetable on Shahaf (tichonoz.shahaf.site).
// The site serves plain HTML: a class <select> and a .TTTable grid with
// .TTLesson (regular lessons) and .TTChange (exams, substitutions, cancellations, events).

export const SHAHAF_BASE = "https://tichonoz.shahaf.site";

// Known class ids (fallback if the class list cannot be read)
export const KNOWN_CLASSES: Record<string, number> = {
  י1: 23, י2: 24, י3: 25, י4: 26, י5: 29,
  יא1: 30, יא2: 31, יא3: 32, יא4: 33, יא5: 36,
  יב1: 37, יב2: 38, יב3: 39, יב4: 40,
};

export function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

const stripTags = (s: string) => decodeEntities(s.replace(/<br\s*\/?>/gi, " · ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const normLabel = (s: string) => s.replace(/['"״׳\s]/g, "");

export function parseClassList(html: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of html.matchAll(/<option[^>]*value="(\d+)"[^>]*>([^<]*)<\/option>/g)) {
    out[normLabel(decodeEntities(m[2]))] = Number(m[1]);
  }
  return out;
}

const CHANGE_KIND: Record<string, TTChangeKind> = {
  TableExamChange: "exam",
  TableFillChange: "fill",
  TableFreeChange: "free",
  TableEventChange: "event",
};

export function parseTimetable(html: string, className: string): Omit<Timetable, "source" | "fetchedAt"> | null {
  const start = html.indexOf('<table class="TTTable"');
  if (start < 0) return null;
  const end = html.indexOf("</table>", start);
  const table = html.slice(start, end);
  const rows = table.split(/<tr[^>]*>/).slice(1);
  if (rows.length < 2) return null;

  const days = [...rows[0].matchAll(/<td class="CTitle" data-day="(\d+)">([\s\S]*?)<\/td>/g)].map((m) => {
    const text = stripTags(m[2]);
    const date = text.match(/\d{1,2}\.\d{1,2}/)?.[0];
    return { index: Number(m[1]), name: text.replace(/\d{1,2}\.\d{1,2}/, "").trim(), date };
  });

  const hours: Timetable["hours"] = [];
  const grid: TTCell[][] = [];
  for (const row of rows.slice(1)) {
    const name = row.match(/<td class="CName"[^>]*>([\s\S]*?)<\/td>/);
    if (!name) continue;
    const num = Number(stripTags(name[1]).match(/^\d+/)?.[0] ?? hours.length);
    const times = [...name[1].matchAll(/<span class="hour-time">([^<]*)<\/span>/g)].map((m) => m[1].trim());
    hours.push({ num, start: times[0] ?? "", end: times[1] ?? "" });

    const cells: TTCell[] = days.map(() => ({ lessons: [], changes: [] }));
    const cellParts = row.split(/<td class="TTCell"/).slice(1);
    for (const part of cellParts) {
      const day = Number(part.match(/data-day="(\d+)"/)?.[1] ?? -1);
      const idx = days.findIndex((d) => d.index === day);
      if (idx < 0) continue;
      const seen = new Set<string>();
      for (const m of part.matchAll(/<div class="TTLesson">\s*<b>([\s\S]*?)<\/b>\s*(?:\(([^)]*)\))?/g)) {
        const subject = stripTags(m[1]);
        const room = m[2] ? decodeEntities(m[2]).replace(/\*$/, "").trim() : undefined;
        const key = `${subject}|${room}`;
        if (!subject || seen.has(key)) continue;
        seen.add(key);
        cells[idx].lessons.push({ subject, room });
      }
      const seenC = new Set<string>();
      for (const m of part.matchAll(/<div class="TTChange ([^"]+)"[^>]*>([\s\S]*?)<\/div>/g)) {
        const kind = CHANGE_KIND[m[1].trim()] ?? "other";
        const text = stripTags(m[2]).replace(/\s*\$\s*/g, " ").replace(/\s+/g, " ").trim();
        if (!text || seenC.has(text)) continue;
        seenC.add(text);
        const change: TTChange = { kind, text };
        cells[idx].changes.push(change);
      }
    }
    grid.push(cells);
  }

  const updatedText = stripTags(html.match(/<div class="UpdateDate">([\s\S]*?)<\/div>/)?.[1] ?? "") || undefined;
  return { className, days, hours, grid, updatedText };
}

export function classKey(grade: string, classNum: number) {
  return `${normLabel(grade)}${classNum}`;
}

export async function fetchShahaf(grade: string, classNum: number): Promise<Timetable> {
  const key = classKey(grade, classNum);
  const headers = { "User-Agent": "memukad-student-app/1.0", "Accept-Language": "he" };
  let id = KNOWN_CLASSES[key];
  if (!id) {
    const home = await fetch(`${SHAHAF_BASE}/?tab=timetable&mode=student`, { headers, signal: AbortSignal.timeout(8000) });
    if (!home.ok) throw new Error(`Shahaf ${home.status}`);
    id = parseClassList(await home.text())[key];
  }
  if (!id) throw new Error(`class ${key} not found`);
  const res = await fetch(`${SHAHAF_BASE}/?cls=${id}&tab=changestable&mode=student`, {
    headers,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Shahaf ${res.status}`);
  const parsed = parseTimetable(await res.text(), key);
  if (!parsed || parsed.hours.length === 0) throw new Error("could not parse timetable");
  return { ...parsed, source: "live", fetchedAt: Date.now() };
}

/** Class numbers per grade, e.g. { י: [1,2,3,4,5], יא: [...], יב: [...] } */
export function groupClasses(labels: string[]): Record<string, number[]> {
  const out: Record<string, number[]> = { י: [], יא: [], יב: [] };
  for (const label of labels) {
    const m = label.match(/^(יב|יא|י)(\d{1,2})$/);
    if (m && !out[m[1]].includes(Number(m[2]))) out[m[1]].push(Number(m[2]));
  }
  for (const g of Object.keys(out)) out[g].sort((a, b) => a - b);
  return out;
}

export async function fetchClassList(): Promise<Record<string, number[]>> {
  const res = await fetch(`${SHAHAF_BASE}/?tab=timetable&mode=student`, {
    headers: { "User-Agent": "memukad-student-app/1.0", "Accept-Language": "he" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Shahaf ${res.status}`);
  const grouped = groupClasses(Object.keys(parseClassList(await res.text())));
  if (Object.values(grouped).every((list) => list.length === 0)) throw new Error("no classes found");
  return grouped;
}
