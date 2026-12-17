"use client";

import katex from "katex";
import "katex/dist/katex.min.css";
import { Fragment } from "react";

// Exercise text: paragraphs separated by an empty line, with LaTeX formulas between dollar signs
// ($...$ inside a sentence, $$...$$ for a formula on its own line).
// Every formula is rendered left-to-right inside its own box, so Hebrew text and maths never mix.

const HEBREW = /[֐-׿]/;
const LATIN = /[A-Za-z]/;
const MATH = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;

/** Hebrew paragraphs are right-to-left; a paragraph with only English words is left-to-right */
function dirOf(text: string): "rtl" | "ltr" {
  const words = text.replace(MATH, " ");
  return !HEBREW.test(words) && LATIN.test(words) ? "ltr" : "rtl";
}

function tex(source: string, display: boolean): string {
  return katex.renderToString(source.trim(), { displayMode: display, throwOnError: false, strict: "ignore", output: "html" });
}

/** A run of text with its formulas */
function Inline({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(MATH)) {
    if (m.index > last) parts.push(<Fragment key={key++}>{text.slice(last, m.index)}</Fragment>);
    const display = m[1] !== undefined;
    parts.push(
      <span
        key={key++}
        dir="ltr"
        className={display ? "my-2 block overflow-x-auto overflow-y-hidden py-1 text-center" : "inline-block max-w-full overflow-x-auto overflow-y-hidden py-0.5 align-middle"}
        dangerouslySetInnerHTML={{ __html: tex(m[1] ?? m[2], display) }}
      />,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(<Fragment key={key++}>{text.slice(last)}</Fragment>);
  return <>{parts}</>;
}

/** `inline` = a single run of text (an answer option, the front of a flashcard), without paragraphs */
export function RichText({ text, inline = false, className = "" }: { text: string; inline?: boolean; className?: string }) {
  if (inline) {
    return (
      <span dir={dirOf(text)} className={className}>
        <Inline text={text} />
      </span>
    );
  }
  const paragraphs = text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {paragraphs.map((p, i) => (
        <p key={i} dir={dirOf(p)} className="leading-relaxed whitespace-pre-line">
          <Inline text={p} />
        </p>
      ))}
    </div>
  );
}
