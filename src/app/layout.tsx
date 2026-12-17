import type { Metadata, Viewport } from "next";
import { Heebo, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Heebo for Hebrew and English text · JetBrains Mono for hours, rooms and questionnaire codes
const body = Heebo({ subsets: ["hebrew", "latin"], variable: "--font-body", display: "swap" });
const code = JetBrains_Mono({ subsets: ["latin"], variable: "--font-code", display: "swap" });

export const metadata: Metadata = {
  title: "ממוקד | כל מה שצריך לבגרות, במקום אחד",
  description:
    "ממוקד (Memukad) – מערכת השעות של תיכון עוז, ארכיון בגרויות, הסיכומים שלכם וכלי תרגול, במקום אחד. Everything you need for Bagrut, in one focused workspace.",
  applicationName: "ממוקד",
  keywords: ["בגרות", "ממוקד", "Memukad", "מערכת שעות", "ארכיון בגרויות", "תרגול"],
  openGraph: {
    title: "ממוקד | כל מה שצריך לבגרות, במקום אחד",
    description: "מערכת שעות, ארכיון בגרויות, סיכומים ותרגול לבגרות, במקום אחד.",
    locale: "he_IL",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#f8fafc" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`h-full antialiased ${body.variable} ${code.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
