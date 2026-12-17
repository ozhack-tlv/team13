import "server-only";
import { decodeEntities } from "./shahaf";
import type { GevaLink } from "@/lib/gm/schoolTypes";

// Link index for Yoel Geva's public Bagrut pages. We only collect titles and URLs
// (their terms of use do not allow copying content), and open them on geva.co.il.

export const GEVA_PAGES: { subject: string; url: string; title: string }[] = [
  { subject: "היסטוריה", url: "https://www.geva.co.il/bagrut/history/", title: "מקצוע בגרות היסטוריה" },
  { subject: "ספרות", url: "https://www.geva.co.il/bagrut/literature/", title: "מקצוע בגרות ספרות" },
  { subject: "תנ״ך", url: "https://www.geva.co.il/bagrut/bible/", title: "מקצוע בגרות תנ״ך" },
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
    // humanities Bagrut pages and PDFs only (the site menu links to many unrelated pages)
    const path = decodeURIComponent(href);
    const isPdf = /\.pdf$/i.test(path);
    const isHumanities = /\/bagrut\/(history|literature|bible|civics|hebrew|solutions)/.test(path);
    if (!isPdf && !isHumanities) continue;
    if (/math|physics|psychometry|gmat|english/i.test(path)) continue;
    seen.add(href);
    out.push({ subject, title, url: href });
  }
  return out.slice(0, 12);
}
