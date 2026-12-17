"use client";

import { useAccount } from "./Account";
import { btn, Wordmark } from "./ui";

const PARTS = [
  {
    title: "מערכת השעות",
    text: "מערכת השעות ושינויי היום של הכיתה שלכם מאתר שחף של תיכון עוז, לצד לוח המבחנים של השכבה.",
  },
  {
    title: "ארכיון בגרויות",
    text: "שאלוני בגרות ופתרונות מהארכיון של יואל גבע, מסודרים לפי מקצוע ומועד ונפתחים בתוך האתר.",
  },
  {
    title: "המרחב האישי",
    text: "הסיכומים וקובצי ה-PDF וה-Word שלכם בתיקיות, עם חיפוש בכל הטקסט.",
  },
  {
    title: "כלי למידה",
    text: "כרטיסיות, בוחן ומצגת סיכום מהחומרים שבחרתם, ותרגול שאלות בגרות עם בדיקה לפי מחוון.",
  },
];

/** The only screen a signed-out visitor can see */
export function Landing() {
  const { openAuth } = useAccount();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto w-full max-w-5xl px-6 py-6">
        <Wordmark />
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16">
        <section className="max-w-2xl py-10 sm:py-20">
          <h1 className="text-4xl font-bold leading-[1.15] sm:text-5xl">כל מה שצריך לבגרות, במקום אחד – במיקוד.</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted">
            מיקוד מרכז לתלמידי תיכון עוז את מערכת השעות, את ארכיון הבגרויות, את הסיכומים האישיים ואת כלי הלמידה, ומציג רק את
            מה ששייך לשכבה, לכיתה ולמקצועות שלכם.
          </p>
          <button onClick={openAuth} className={`${btn.primary} mt-8 px-6 py-3 text-lg`}>
            כניסה / הרשמה
          </button>
        </section>

        <section aria-label="מה יש במיקוד" className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2">
          {PARTS.map((p, i) => (
            <div key={p.title} className="bg-card p-6">
              <p className="mb-3 font-mono text-xs text-muted">0{i + 1}</p>
              <h2 className="mb-1 text-lg font-semibold">{p.title}</h2>
              <p className="text-sm leading-relaxed text-muted">{p.text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-line">
        <p dir="ltr" className="mx-auto w-full max-w-5xl px-6 py-5 text-end text-sm text-muted">
          Memukad · Everything you need for Bagrut, in one focused workspace.
        </p>
      </footer>
    </div>
  );
}
