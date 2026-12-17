import { Suspense } from "react";
import GmasterApp from "@/components/gm/App";

// One shared shell for every screen of the app. Each screen has its own URL
// (a page.tsx below), and the shell picks what to show from the address,
// so moving between screens never reloads the app or loses its state.
// Suspense is needed because exam pages (/archive/…) have addresses that are
// only known when the page is requested.
export default function GmasterLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <GmasterApp />
      </Suspense>
      {children}
    </>
  );
}
