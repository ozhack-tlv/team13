"use client";

// Client-side text extraction for uploaded files. Heavy libraries load only when needed.

import type { SpaceFile } from "./idb";

export const ACCEPT = ".pdf,.txt,.md,.docx";
export const MAX_FILE_MB = 15;

export function kindOf(name: string): SpaceFile["kind"] | null {
  const ext = name.toLowerCase().split(".").pop();
  if (ext === "pdf" || ext === "txt" || ext === "md" || ext === "docx") return ext;
  return null;
}

async function pdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    // rebuild lines from text items using their vertical position
    let lastY: number | null = null;
    let line = "";
    const lines: string[] = [];
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = Math.round(item.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        lines.push(line.trim());
        line = "";
      }
      line += item.str + (item.hasEOL ? "\n" : " ");
      lastY = y;
    }
    if (line.trim()) lines.push(line.trim());
    pages.push(lines.join("\n"));
  }
  await task.destroy();
  return pages.join("\n\n");
}

async function docxText(file: File): Promise<string> {
  const mod = (await import("mammoth/mammoth.browser")) as typeof import("mammoth/mammoth.browser") & {
    default?: typeof import("mammoth/mammoth.browser");
  };
  const mammoth = mod.default ?? mod;
  const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return res.value;
}

export async function extractText(file: File): Promise<{ kind: SpaceFile["kind"]; text: string }> {
  const kind = kindOf(file.name);
  if (!kind || kind === "note") throw new Error("סוג קובץ לא נתמך – אפשר PDF, DOCX, TXT או MD");
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`הקובץ גדול מ-${MAX_FILE_MB}MB`);
  let text: string;
  if (kind === "pdf") text = await pdfText(file);
  else if (kind === "docx") text = await docxText(file);
  else text = await file.text();
  text = text.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!text) throw new Error(kind === "pdf" ? "לא נמצא טקסט בקובץ (ייתכן שזה PDF סרוק)" : "הקובץ ריק");
  return { kind, text };
}
