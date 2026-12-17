import { isDbConfigured, sql } from "@/lib/db";
import { fetchGevaSubjects, GEVA_PAGES } from "@/lib/server/geva";
import type { GevaIndex, GevaLink, GevaSubject } from "@/lib/gm/schoolTypes";

// GET /api/yoel-geva[?fresh=1] – list of the Bagrut questionnaires and solutions that
// Yoel Geva publishes (names + links only; the PDF files stay on geva.co.il).
// The list is kept in our database (table exam_index) and re-read from Geva's site
// at most once a day, so a normal visit never has to contact Geva for it.

const MEMORY_TTL_MS = 10 * 60 * 1000;
// v2: subjects, terms and exams carry URL ids
const SOURCE = "geva-v2";
let memory: { at: number; data: GevaIndex } | null = null;

const links: GevaLink[] = GEVA_PAGES.map((p) => ({ subject: p.subject, title: p.title, url: p.url }));

async function readSaved(): Promise<{ subjects: GevaSubject[]; fetchedAt: number; fresh: boolean } | null> {
  if (!isDbConfigured) return null;
  try {
    // the database decides if the copy is less than a day old (its clock, not this computer's)
    const rows = await sql`
      select data, fetched_at, fetched_at > now() - interval '24 hours' as fresh
      from exam_index where source = ${SOURCE}`;
    if (!rows[0]) return null;
    const subjects = rows[0].data as GevaSubject[];
    return Array.isArray(subjects) && subjects.length ? { subjects, fetchedAt: new Date(rows[0].fetched_at as string).getTime(), fresh: rows[0].fresh === true } : null;
  } catch {
    return null; // table missing or database unreachable
  }
}

async function save(subjects: GevaSubject[]) {
  if (!isDbConfigured) return;
  try {
    await sql`
      insert into exam_index (source, data, fetched_at)
      values (${SOURCE}, ${JSON.stringify(subjects)}::jsonb, now())
      on conflict (source) do update set data = excluded.data, fetched_at = now()`;
  } catch {
    /* keep working without the saved copy */
  }
}

export async function GET(request: Request) {
  const fresh = new URL(request.url).searchParams.get("fresh") === "1";
  if (!fresh && memory && Date.now() - memory.at < MEMORY_TTL_MS) return Response.json(memory.data);

  const saved = await readSaved();
  const done = (data: GevaIndex) => {
    memory = { at: Date.now(), data };
    return Response.json(data);
  };
  if (saved && !fresh && saved.fresh) {
    return done({ source: "live", from: "database", fetchedAt: saved.fetchedAt, links, subjects: saved.subjects });
  }
  try {
    const subjects = await fetchGevaSubjects();
    await save(subjects);
    return done({ source: "live", from: "geva", fetchedAt: Date.now(), links, subjects });
  } catch {
    // Geva is unreachable: the saved copy is still good
    if (saved) return done({ source: "live", from: "database", fetchedAt: saved.fetchedAt, links, subjects: saved.subjects });
    if (memory) return Response.json(memory.data);
    return Response.json({ source: "static", fetchedAt: Date.now(), links, subjects: [] } satisfies GevaIndex);
  }
}
