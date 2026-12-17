import { parseExamSheet, SHEET_GIDS, sheetCsvUrl } from "@/lib/server/examSheet";
import { SHEET_SNAPSHOT, SHEET_SNAPSHOT_DATE } from "@/data/examSheetSnapshot";
import type { ExamCalendar } from "@/lib/gm/schoolTypes";

// GET /api/exam-calendar?grade=יא&class=3[&fresh=1]
// The school's semester exam calendar from the public Google Sheet (CSV export).

const TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; csv: string }>();

export async function GET(request: Request) {
  const url = new URL(request.url);
  const grade = url.searchParams.get("grade") ?? "";
  const classNum = Number(url.searchParams.get("class"));
  const fresh = url.searchParams.get("fresh") === "1";
  if (!SHEET_GIDS[grade] || !(classNum >= 1 && classNum <= 12)) {
    return Response.json({ error: "grade must be י/יא/יב and class 1-12" }, { status: 400 });
  }

  const hit = cache.get(grade);
  if (!fresh && hit && Date.now() - hit.at < TTL_MS) {
    return Response.json({ ...parseExamSheet(hit.csv, grade, classNum), source: "live", fetchedAt: hit.at } satisfies ExamCalendar);
  }
  try {
    const res = await fetch(sheetCsvUrl(grade), { signal: AbortSignal.timeout(8000), redirect: "follow" });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.includes("csv")) throw new Error(`sheet ${res.status}`);
    const csv = await res.text();
    cache.set(grade, { at: Date.now(), csv });
    return Response.json({ ...parseExamSheet(csv, grade, classNum), source: "live", fetchedAt: Date.now() } satisfies ExamCalendar);
  } catch (e) {
    const reason = e instanceof Error ? e.message : "unknown";
    return Response.json({
      ...parseExamSheet(SHEET_SNAPSHOT[grade], grade, classNum),
      source: "snapshot",
      fetchedAt: Date.now(),
      note: `לא הצלחנו לסנכרן את הגיליון (${reason}). מוצג עותק שמור מ-${SHEET_SNAPSHOT_DATE}.`,
    } satisfies ExamCalendar);
  }
}
