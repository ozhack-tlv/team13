import GmasterApp from "@/components/gm/App";

// One shared shell for every gmaster screen. Each screen has its own URL
// (a page.tsx below), and the shell picks what to show from the address,
// so moving between screens never reloads the app or loses its state.
export default function GmasterLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <GmasterApp />
      {children}
    </>
  );
}
