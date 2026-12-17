import { extractGevaLinks, GEVA_PAGES } from "@/lib/server/geva";
import type { GevaIndex, GevaLink } from "@/lib/gm/schoolTypes";

// GET /api/yoel-geva[?fresh=1] – index of Bagrut links on geva.co.il (links only).

const TTL_MS = 6 * 60 * 60 * 1000;
let cache: { at: number; data: GevaIndex } | null = null;

export async function GET(request: Request) {
  const fresh = new URL(request.url).searchParams.get("fresh") === "1";
  if (!fresh && cache && Date.now() - cache.at < TTL_MS) return Response.json(cache.data);

  const base: GevaLink[] = GEVA_PAGES.map((p) => ({ subject: p.subject, title: p.title, url: p.url }));
  const results = await Promise.allSettled(
    GEVA_PAGES.slice(0, 4).map(async (p) => {
      const res = await fetch(p.url, { headers: { "User-Agent": "gmaster-student-app/1.0" }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(String(res.status));
      return extractGevaLinks(await res.text(), p.subject);
    }),
  );
  const live = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const known = new Set(base.map((l) => l.url));
  const links = [...base, ...live.filter((l) => !known.has(l.url) && (known.add(l.url), true))];
  const data: GevaIndex = {
    source: results.some((r) => r.status === "fulfilled") ? "live" : "static",
    fetchedAt: Date.now(),
    links,
  };
  cache = { at: Date.now(), data };
  return Response.json(data);
}
