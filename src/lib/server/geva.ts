import "server-only";
import { decodeEntities } from "./shahaf";
import type { GevaDoc, GevaExam, GevaLink, GevaSubject, GevaTerm } from "@/lib/gm/schoolTypes";

// Link index for Yoel Geva's public Bagrut pages. We only collect titles and URLs
// (their terms of use do not allow copying content), and open them on geva.co.il.

export const GEVA_PAGES: { subject: string; url: string; title: string }[] = [
  { subject: "מתמטיקה", url: "https://www.geva.co.il/bagrut/math/", title: "מקצוע בגרות מתמטיקה" },
  { subject: "אנגלית", url: "https://www.geva.co.il/bagrut/english/", title: "מקצוע בגרות אנגלית" },
  { subject: "פיזיקה", url: "https://www.geva.co.il/bagrut/physics/", title: "מקצוע בגרות פיזיקה" },
  { subject: "כימיה", url: "https://www.geva.co.il/bagrut/chemistry/", title: "מקצוע בגרות כימיה" },
  { subject: "ביולוגיה", url: "https://www.geva.co.il/bagrut/biology/", title: "מקצוע בגרות ביולוגיה" },
  { subject: "היסטוריה", url: "https://www.geva.co.il/bagrut/history/", title: "מקצוע בגרות היסטוריה" },
  { subject: "אזרחות", url: "https://www.geva.co.il/bagrut/civics/", title: "מקצוע בגרות אזרחות" },
  { subject: "ספרות", url: "https://www.geva.co.il/bagrut/literature/", title: "מקצוע בגרות ספרות" },
  { subject: "תנ״ך", url: "https://www.geva.co.il/bagrut/bible/", title: "מקצוע בגרות תנ״ך" },
  { subject: "לשון", url: "https://www.geva.co.il/bagrut/hebrew/", title: "מקצוע בגרות לשון" },
  { subject: "כללי", url: "https://www.geva.co.il/bagrut/solutions/", title: "פתרון בחינות הבגרות" },
  { subject: "כללי", url: "https://www.geva.co.il/bagrut/timetable-2-2/", title: "מועדי בגרויות" },
];

const RELEVANT = /בגרות|פתרון|פתרונות|שאלון|קיץ|חורף|מועד|20[2-3]\d/;

export function extractGevaLinks(html: string, subject: string): GevaLink[] {
  const out: GevaLink[] = [];
  const seen = new Set<string>();
  for (const m of html.matchAll(/<a[^>]+href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    let href = decodeEntities(m[1]);
    if (href.startsWith("//")) href = `https:${href}`;
    if (!/^https?:\/\/(www\.|files\.)?geva\.co\.il\//.test(href)) continue;
    const title = decodeEntities(m[2].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
    if (!title || title.length > 90 || seen.has(href)) continue;
    if (!RELEVANT.test(title) && !/\.pdf$/i.test(href)) continue;
    if (/course|teacher|register|הרשמה|קורס|הסכם/i.test(href + title)) continue;
    // Bagrut subject pages and PDFs only (the site menu links to many unrelated pages)
    const path = decodeURIComponent(href);
    const isPdf = /\.pdf$/i.test(path);
    const isBagrut = /\/bagrut\/(math|english|physics|chemistry|biology|history|civics|literature|bible|hebrew|solutions)/.test(path);
    if (!isPdf && !isBagrut) continue;
    if (/psychometry|gmat|course|register/i.test(path)) continue;
    seen.add(href);
    out.push({ subject, title, url: href });
  }
  return out.slice(0, 12);
}

// ---------- index of exam / solution PDFs ----------
// Geva's "פתרון בחינות הבגרות" page is driven by one data file that lists, for every
// subject and exam date, the links to the questionnaire and solution PDFs.
// We keep only the list (names + links). The PDFs themselves stay on Geva's servers
// and are shown straight from there; nothing is copied to this site.

const GEVA_DATA_URL = "https://www.geva.co.il/bagrut-solutions-embed/assets/data/bagrut.js";

// Geva's exam data file uses short English keys per subject. A few variants exist
// per unit level (math-3 / math-4 / math-5, english-3…), so we map all of them to
// the single Hebrew subject name the rest of the app uses.
const SUBJECT_KEYS: Record<string, string> = {
  math: "מתמטיקה",
  "math-3": "מתמטיקה",
  "math-4": "מתמטיקה",
  "math-5": "מתמטיקה",
  english: "אנגלית",
  "english-3": "אנגלית",
  "english-4": "אנגלית",
  "english-5": "אנגלית",
  physics: "פיזיקה",
  chemistry: "כימיה",
  biology: "ביולוגיה",
  civics: "אזרחות",
  history: "היסטוריה",
  literature: "ספרות",
  bible: "תנ״ך",
  hebrew: "לשון",
  lashon: "לשון",
};

const SEASONS: Record<string, string> = { summer: "קיץ", winter: "חורף", spring: "אביב", autumn: "סתיו" };

/** Only real PDF files on Geva's own file server, with a safely encoded path */
function safePdfUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const u = new URL(raw.startsWith("//") ? `https:${raw}` : raw);
    if (u.protocol !== "https:" || u.hostname !== "files.geva.co.il") return null;
    if (!/\.pdf$/i.test(decodeURIComponent(u.pathname))) return null;
    return u.href;
  } catch {
    return null;
  }
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
/** make an id unique inside its list: "x", "x-2", "x-3"… */
function unique(id: string, used: Set<string>): string {
  let out = id;
  for (let n = 2; used.has(out); n++) out = `${id}-${n}`;
  used.add(out);
  return out;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function parseGevaData(js: string): GevaSubject[] {
  const start = js.indexOf("{");
  const end = js.lastIndexOf("}");
  if (start < 0 || end < start) return [];
  const data = JSON.parse(js.slice(start, end + 1)) as { subjects?: unknown };
  if (!Array.isArray(data.subjects)) return [];

  const out: GevaSubject[] = [];
  for (const raw of data.subjects as Record<string, unknown>[]) {
    const key = str(raw.key);
    const subject = SUBJECT_KEYS[key];
    if (!subject || !Array.isArray(raw.terms)) continue;
    const terms: GevaTerm[] = [];
    const termIds = new Set<string>();
    for (const t of raw.terms as Record<string, unknown>[]) {
      const exams: GevaExam[] = [];
      const examIds = new Set<string>();
      const notes: string[] = [];
      for (const sitting of (Array.isArray(t.m) ? t.m : []) as Record<string, unknown>[]) {
        if (str(sitting.d)) notes.push(str(sitting.d));
        const sittingTitle = str(sitting.t);
        for (const q of (Array.isArray(sitting.q) ? sitting.q : []) as Record<string, unknown>[]) {
          const docs: GevaDoc[] = [];
          for (const l of (Array.isArray(q.l) ? q.l : []) as unknown[]) {
            if (!Array.isArray(l)) continue;
            const url = safePdfUrl(l[1]);
            if (url) docs.push({ label: str(l[0]) || "קובץ", url });
          }
          if (!docs.length) continue;
          const name = str(q.n) || sittingTitle || "שאלון";
          exams.push({ id: unique(slug(name) || "exam", examIds), name: name.slice(0, 80), docs });
        }
      }
      if (!exams.length) continue;
      terms.push({
        id: unique(slug(`${str(t.year)}-${str(t.season)}`) || "term", termIds),
        title: str(t.h) || str(t.crumb),
        year: str(t.year),
        season: SEASONS[str(t.season)] ?? "",
        note: notes.join(" · ").slice(0, 240) || undefined,
        exams,
      });
    }
    if (terms.length) out.push({ key, subject, url: str(raw.url) || "https://www.geva.co.il/bagrut/solutions/", terms });
  }
  // Keys like math-3, math-4 and math-5 all map to "מתמטיקה"; merge them into one subject
  // so the archive lists each Hebrew subject once.
  const merged = new Map<string, GevaSubject>();
  for (const s of out) {
    const prev = merged.get(s.subject);
    if (!prev) {
      merged.set(s.subject, { ...s, key: slug(s.subject) || s.key });
      continue;
    }
    const used = new Set(prev.terms.map((t) => t.id));
    for (const t of s.terms) prev.terms.push({ ...t, id: unique(t.id, used) });
  }
  return [...merged.values()];
}

export async function fetchGevaSubjects(): Promise<GevaSubject[]> {
  const res = await fetch(GEVA_DATA_URL, { headers: { "User-Agent": "memukad-student-app/1.0" }, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Geva ${res.status}`);
  const subjects = parseGevaData(await res.text());
  if (!subjects.length) throw new Error("no exams found");
  return subjects;
}
