import type { Metadata, Viewport } from "next";
import { Assistant, Rubik } from "next/font/google";
import "./globals.css";

const assistant = Assistant({ subsets: ["hebrew", "latin"], variable: "--font-assistant", display: "swap" });
const rubik = Rubik({ subsets: ["hebrew", "latin"], variable: "--font-rubik", display: "swap" });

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

export const viewport: Viewport = { themeColor: "#1f3fbf" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`h-full antialiased ${assistant.variable} ${rubik.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
