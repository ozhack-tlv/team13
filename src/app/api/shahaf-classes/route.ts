import { fetchClassList, groupClasses, KNOWN_CLASSES } from "@/lib/server/shahaf";
import type { ClassList } from "@/lib/gm/schoolTypes";

// GET /api/shahaf-classes[?fresh=1] – which classes exist in every grade,
// read from the class list on the school's Shahaf timetable site.

const TTL_MS = 60 * 60 * 1000;
let cache: { at: number; data: ClassList } | null = null;

export async function GET(request: Request) {
  const fresh = new URL(request.url).searchParams.get("fresh") === "1";
  if (!fresh && cache && Date.now() - cache.at < TTL_MS) return Response.json(cache.data);
  try {
    const data: ClassList = { source: "live", fetchedAt: Date.now(), classes: await fetchClassList() };
    cache = { at: Date.now(), data };
    return Response.json(data);
  } catch {
    // Shahaf is unreachable: use the class list we saw last time we checked
    return Response.json({ source: "saved", fetchedAt: Date.now(), classes: groupClasses(Object.keys(KNOWN_CLASSES)) } satisfies ClassList);
  }
}
