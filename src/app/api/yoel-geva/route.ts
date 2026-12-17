import { fetchGevaSubjects, GEVA_PAGES } from "@/lib/server/geva";
import type { GevaIndex, GevaLink } from "@/lib/gm/schoolTypes";

// GET /api/yoel-geva[?fresh=1] – list of the Bagrut questionnaires and solutions that
// Yoel Geva publishes (names + links only). The PDFs are displayed from geva.co.il.

const TTL_MS = 6 * 60 * 60 * 1000;
let cache: { at: number; data: GevaIndex } | null = null;

export async function GET(request: Request) {
  const fresh = new URL(request.url).searchParams.get("fresh") === "1";
  if (!fresh && cache && Date.now() - cache.at < TTL_MS) return Response.json(cache.data);

  const links: GevaLink[] = GEVA_PAGES.map((p) => ({ subject: p.subject, title: p.title, url: p.url }));
  try {
    const data: GevaIndex = { source: "live", fetchedAt: Date.now(), links, subjects: await fetchGevaSubjects() };
    cache = { at: Date.now(), data };
    return Response.json(data);
  } catch {
    // keep serving the last good list if we have one
    if (cache) return Response.json(cache.data);
    return Response.json({ source: "static", fetchedAt: Date.now(), links, subjects: [] } satisfies GevaIndex);
  }
}
