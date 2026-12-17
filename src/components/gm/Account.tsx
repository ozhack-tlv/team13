"use client";

import { Cloud, CloudOff, Loader2, LogIn, LogOut, Mail, Settings } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { useStore } from "@/lib/gm/store";
import { btn, input, Modal } from "./ui";

export type SyncState = "off" | "loading" | "saving" | "synced" | "error";

export interface AccountUser {
  id: string;
  name: string;
  email: string;
}

/** The signed-in user (or null), read from the login session */
function useUser(): { user: AccountUser | null; pending: boolean } {
  const session = authClient.useSession();
  const u = session.data?.user;
  return { user: u ? { id: u.id, name: u.name ?? "", email: u.email ?? "" } : null, pending: session.isPending };
}

/**
 * Keeps the student's data in their account:
 * after sign-in the account's data is combined with this device's data,
 * and every later change is saved to the database a moment after it happens.
 */
function useAccountSync(user: AccountUser | null): SyncState {
  const { data, ready, mergeRemote, toast } = useStore();
  const [state, setState] = useState<SyncState>("off");
  const loadedFor = useRef<string | null>(null);
  // set when the account copy has been loaded, which is when saving may start
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const lastSaved = useRef("");
  const userId = user?.id ?? null;

  // 1. on sign-in: load the account's copy once
  useEffect(() => {
    // one attempt per sign-in (a failed load is retried on the next page load)
    if (!ready || !userId || loadedFor.current === userId) return;
    let alive = true;
    const id = userId;
    loadedFor.current = id;
    (async () => {
      setState("loading");
      try {
        const res = await fetch("/api/user-data");
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { data: unknown };
        if (!alive) return;
        if (body.data) mergeRemote(body.data);
        setLoadedId(id);
        setState("synced");
      } catch {
        if (!alive) return;
        setState("error");
        toast("התחברתם, אבל הנתונים עדיין לא נשמרים בחשבון. הם נשמרים במכשיר הזה.", "info");
      }
    })();
    return () => {
      alive = false;
    };
  }, [ready, userId, mergeRemote, toast]);

  // 2. after that: save every change (waits 1.5 seconds so typing does not flood the server)
  useEffect(() => {
    if (!userId || loadedId !== userId) return;
    const json = JSON.stringify({ data });
    if (json === lastSaved.current) return;
    const timer = setTimeout(async () => {
      setState("saving");
      try {
        const res = await fetch("/api/user-data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: json });
        if (!res.ok) throw new Error(String(res.status));
        lastSaved.current = json;
        setState("synced");
      } catch {
        setState("error");
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [data, userId, loadedId]);

  return user ? state : "off";
}

interface AccountCtx {
  user: AccountUser | null;
  pending: boolean;
  sync: SyncState;
  /** open the login window (or the account window when signed in) */
  openAccount: () => void;
}
const Ctx = createContext<AccountCtx | null>(null);

export function useAccount(): AccountCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAccount outside AccountProvider");
  return c;
}

/** One place that knows who is signed in and keeps their data saved. Wraps the whole app. */
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const { user, pending } = useUser();
  const sync = useAccountSync(user);
  const { go } = useStore();
  const [open, setOpen] = useState(false);
  const value = useMemo<AccountCtx>(
    () => ({ user, pending, sync, openAccount: () => setOpen(true) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- user is a new object every render; its id and name say if it changed
    [user?.id, user?.name, user?.email, pending, sync],
  );
  return (
    <Ctx.Provider value={value}>
      {children}
      <Modal open={open} onClose={() => setOpen(false)} title={user ? "החשבון שלי" : "התחברות ל-gmaster"}>
        {user ? (
          <AccountPanel
            user={user}
            sync={sync}
            onClose={() => setOpen(false)}
            onSettings={() => {
              setOpen(false);
              go("settings");
            }}
          />
        ) : (
          <AuthForm onDone={() => setOpen(false)} />
        )}
      </Modal>
    </Ctx.Provider>
  );
}

export const SYNC_TEXT: Record<SyncState, string> = {
  off: "",
  loading: "טוען את הנתונים מהחשבון…",
  saving: "שומר בחשבון…",
  synced: "הנתונים שמורים בחשבון שלכם ויופיעו בכל מכשיר שתתחברו ממנו.",
  error: "לא הצלחנו לשמור בחשבון כרגע. הנתונים נשמרים במכשיר הזה וננסה שוב בשינוי הבא.",
};

/** Header button: "התחברות" when signed out, the account + sync status when signed in */
export function AccountButton() {
  const { user, pending, sync, openAccount } = useAccount();
  return (
    <button
      onClick={openAccount}
      className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition ${
        user ? (sync === "error" ? "bg-amber-50 text-warn" : "bg-brand-soft text-brand") : "bg-brand text-white hover:brightness-110"
      }`}
      title={user ? `מחוברים כ-${user.email}` : "התחברות כדי לשמור את ההתקדמות בחשבון"}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : user ? (
        sync === "error" ? <CloudOff className="size-4" /> : sync === "saving" || sync === "loading" ? <Loader2 className="size-4 animate-spin" /> : <Cloud className="size-4" />
      ) : (
        <LogIn className="size-4" />
      )}
      <span className="hidden sm:inline">{user ? "החשבון שלי" : "התחברות"}</span>
    </button>
  );
}

function AccountPanel({ user, sync, onClose, onSettings }: { user: AccountUser; sync: SyncState; onClose: () => void; onSettings: () => void }) {
  const { toast } = useStore();
  const [busy, setBusy] = useState(false);
  const signOut = async () => {
    setBusy(true);
    try {
      await authClient.signOut();
      toast("התנתקתם. הנתונים נשארים שמורים בחשבון.", "info");
      onClose();
    } catch {
      toast("ההתנתקות נכשלה, נסו שוב", "error");
    }
    setBusy(false);
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-paper p-4">
        <p className="font-bold">{user.name || "משתמש/ת"}</p>
        <p dir="ltr" className="text-end text-sm text-muted">
          {user.email}
        </p>
      </div>
      <p className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${sync === "error" ? "bg-amber-50 text-warn" : "bg-green-50 text-ok"}`}>
        {sync === "error" ? <CloudOff className="mt-0.5 size-4 shrink-0" /> : <Cloud className="mt-0.5 size-4 shrink-0" />}
        {SYNC_TEXT[sync]}
      </p>
      <p className="text-xs text-muted">
        בחשבון נשמרים: הפרופיל, התשובות והציונים, מפת השליטה, המושגון, המתכונת והשאלות שהוספתם. קבצים שהעליתם למרחב האישי ו-PDF ששמרתם נשארים במכשיר הזה בלבד.
      </p>
      <button onClick={onSettings} className={btn.primary}>
        <Settings className="size-4" /> הגדרות החשבון והכיתה
      </button>
      <button onClick={signOut} disabled={busy} className={btn.secondary}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />} התנתקות
      </button>
    </div>
  );
}

/** Turns a login error into a short Hebrew message */
export function errorText(e: unknown): string {
  const err = e as { code?: string; message?: string; error?: { code?: string; message?: string } } | null;
  const code = `${err?.error?.code ?? ""} ${err?.code ?? ""} ${err?.error?.message ?? err?.message ?? ""}`.toLowerCase();
  // the login service only answers sites that were approved for it (set by the teacher)
  if (/invalid_origin|invalid_callbackurl|trusted/.test(code)) {
    return "ההתחברות עדיין לא הופעלה לכתובת של האתר הזה. צריך שהמורה יוסיף את כתובת האתר לרשימת הדומיינים המורשים של שירות ההתחברות.";
  }
  if (/invalid.*(email|password|credential)|credential/.test(code)) return "האימייל או הסיסמה לא נכונים";
  if (/already|exists/.test(code)) return "כבר יש חשבון עם האימייל הזה. נסו להתחבר";
  if (/password.*(short|weak|length)|too_short/.test(code)) return "הסיסמה קצרה מדי (לפחות 8 תווים)";
  if (/verif/.test(code)) return "צריך לאשר את האימייל. בדקו את תיבת הדואר";
  if (/provider|social|oauth/.test(code)) return "ההתחברות עם Google לא זמינה כרגע";
  return "ההתחברות נכשלה. בדקו את הפרטים ונסו שוב";
}

function AuthForm({ onDone }: { onDone: () => void }) {
  const { toast } = useStore();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "up" && name.trim().length < 2) return setError("כתבו שם (לפחות 2 תווים)");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("כתובת האימייל לא תקינה");
    if (password.length < 8) return setError("הסיסמה צריכה לפחות 8 תווים");
    setBusy("email");
    try {
      const res =
        mode === "up"
          ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
          : await authClient.signIn.email({ email: email.trim(), password });
      if (res?.error) throw res.error;
      toast(mode === "up" ? "החשבון נוצר! ההתקדמות תישמר בו מעכשיו" : "התחברתם בהצלחה");
      onDone();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(null);
  };

  const google = async () => {
    setError(null);
    setBusy("google");
    try {
      // goes to Google and comes back to the page the student was on (same site, so a path is enough)
      const res = await authClient.signIn.social({ provider: "google", callbackURL: window.location.pathname + window.location.search });
      if (res?.error) throw res.error;
    } catch (err) {
      setError(errorText(err));
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="-mt-2 text-sm text-muted">עם חשבון, ההתקדמות שלכם נשמרת במסד הנתונים ולא רק במכשיר הזה. אפשר להמשיך להשתמש באתר גם בלי להתחבר.</p>

      <button onClick={google} disabled={busy !== null} className={`${btn.secondary} py-3`}>
        {busy === "google" ? <Loader2 className="size-5 animate-spin" /> : <GoogleMark />}
        המשך עם Google (Gmail)
      </button>

      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> או עם אימייל וסיסמה <span className="h-px flex-1 bg-line" />
      </div>

      <div className="grid grid-cols-2 rounded-xl border border-line bg-white p-1 text-sm font-semibold">
        {(["in", "up"] as const).map((m) => (
          <button key={m} type="button" onClick={() => (setMode(m), setError(null))} className={`rounded-lg py-2 ${mode === m ? "bg-brand text-white" : "text-muted"}`}>
            {m === "in" ? "יש לי חשבון" : "חשבון חדש"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
        {mode === "up" && (
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">שם מלא</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className={input} maxLength={40} autoComplete="name" />
          </label>
        )}
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">אימייל</span>
          <input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className={input} autoComplete="email" placeholder="name@gmail.com" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">סיסמה{mode === "up" && " (לפחות 8 תווים)"}</span>
          <input
            type="password"
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
            autoComplete={mode === "up" ? "new-password" : "current-password"}
          />
        </label>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-bad">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy !== null} className={`${btn.primary} py-3`}>
          {busy === "email" ? <Loader2 className="size-5 animate-spin" /> : <Mail className="size-5" />}
          {mode === "up" ? "יצירת חשבון" : "התחברות"}
        </button>
      </form>
    </div>
  );
}

function GoogleMark() {
  return (
    <span aria-hidden className="grid size-5 place-items-center rounded-full bg-white font-display text-sm font-bold text-brand ring-1 ring-line">
      G
    </span>
  );
}
