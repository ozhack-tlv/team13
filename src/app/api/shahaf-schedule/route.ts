import { classKey, fetchShahaf } from "@/lib/server/shahaf";
import type { Timetable } from "@/lib/gm/schoolTypes";
import snapshot from "@/data/shahafSnapshot.json";

// GET /api/shahaf-schedule?grade=יא&class=3[&fresh=1]
// Live timetable + this week's changes from Shahaf, with a saved-copy fallback.

const TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; data: Timetable }>();
const SNAP = snapshot as Record<string, Timetable>;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const grade = url.searchParams.get("grade") ?? "";
  const classNum = Number(url.searchParams.get("class"));
  const fresh = url.searchParams.get("fresh") === "1";
  if (!["י", "יא", "יב"].includes(grade) || !(classNum >= 1 && classNum <= 12)) {
    return Response.json({ error: "grade must be י/יא/יב and class 1-12" }, { status: 400 });
  }
  const key = classKey(grade, classNum);

  const hit = cache.get(key);
  if (!fresh && hit && Date.now() - hit.at < TTL_MS) return Response.json(hit.data);

  try {
    const data = await fetchShahaf(grade, classNum);
    cache.set(key, { at: Date.now(), data });
    return Response.json(data);
  } catch (e) {
    const reason = e instanceof Error ? e.message : "unknown";
    const own = SNAP[key];
    if (own) {
      return Response.json({
        ...own,
        source: "snapshot",
        grid: own.grid.map((row) => row.map((c) => ({ ...c, changes: [] }))),
        note: `לא הצלחנו להתחבר לשחף (${reason}). מוצג עותק שמור של המערכת, בלי שינויים יומיים.`,
      } satisfies Timetable);
    }
    const sameGrade = Object.keys(SNAP).find((k) => k.startsWith(grade) && /^\d+$/.test(k.slice(grade.length)));
    const base = sameGrade ? SNAP[sameGrade] : Object.values(SNAP)[0];
    if (base) {
      return Response.json({
        ...base,
        source: "sample",
        className: key,
        grid: base.grid.map((row) => row.map((c) => ({ ...c, changes: [] }))),
        note: `הכיתה ${key} לא נמצאה במערכת שחף. מוצגת מערכת לדוגמה של כיתה ${base.className}.`,
      } satisfies Timetable);
    }
    return Response.json({ error: "timetable unavailable", reason }, { status: 502 });
  }
}
