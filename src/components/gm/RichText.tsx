"use client";

// Exercise text: paragraphs separated by an empty line.
// Each paragraph gets its own direction, so a Hebrew text can quote an English line and stay tidy.

const HEBREW = /[֐-׿]/;
const dirOf = (text: string) => (HEBREW.test(text) ? "rtl" : "ltr");

/** `inline` = a single run of text (an answer option), without paragraphs */
export function RichText({ text, inline = false, className = "" }: { text: string; inline?: boolean; className?: string }) {
  if (inline) {
    return (
      <span dir={dirOf(text)} className={className}>
        {text}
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
        <p key={i} dir={dirOf(p)} className="whitespace-pre-line leading-relaxed">
          {p}
        </p>
      ))}
    </div>
  );
}
