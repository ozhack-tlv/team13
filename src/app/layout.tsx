import type { Metadata, Viewport } from "next";
import { Frank_Ruhl_Libre, Heebo } from "next/font/google";
import "./globals.css";

// body text: Heebo · headings: Frank Ruhl Libre (a Hebrew serif, fits text-heavy subjects)
const body = Heebo({ subsets: ["hebrew", "latin"], variable: "--font-body", display: "swap" });
const heading = Frank_Ruhl_Libre({ subsets: ["hebrew", "latin"], variable: "--font-heading", display: "swap" });

export const metadata: Metadata = {
  title: "gmaster | תרגול חכם לבגרות במקצועות רבי-מלל",
  description:
    "ג׳י מאסטר – תרגול לבגרות באזרחות, היסטוריה, ספרות, תנ״ך ולשון. בדיקה לפי מחוון, משוב מיידי, מפת שליטה אישית ומתכונות בתנאי בגרות.",
  applicationName: "gmaster",
  keywords: ["בגרות", "אזרחות", "היסטוריה", "ספרות", "תנ״ך", "לשון", "מחוון", "תרגול"],
  openGraph: {
    title: "gmaster | תרגול חכם לבגרות במקצועות רבי-מלל",
    description: "תרגול לבגרות שיודע בדיוק איפה אתם מאבדים נקודות.",
    locale: "he_IL",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#0c5a6b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`h-full antialiased ${body.variable} ${heading.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
