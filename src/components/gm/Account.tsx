"use client";

import { Cloud, CloudOff, Database, KeyRound, Loader2, LogOut, Mail, Sparkles } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { classLabel } from "@/lib/gm/profile";
import { useStore } from "@/lib/gm/store";
import { AiModal, DataModal } from "./Modals";
import { ProfileForm } from "./Profile";
import { btn, input, Modal } from "./ui";

export type SyncState = "off" | "loading" | "saving" | "synced" | "error";
export type Role = "student" | "teacher";

export interface AccountUser {
  id: string;
  name: string;
  email: string;
}

// which account the data saved on this device belongs to
const OWNER_KEY = "gmaster:owner:v1";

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
 * The same request also brings the user's role (student / teacher) from the database.
 */
function useAccountSync(user: AccountUser | null): { sync: SyncState; role: Role } {
  const { data, ready, mergeRemote, resetAll, toast } = useStore();
  const [state, setState] = useState<SyncState>("off");
  const loadedFor = useRef<string | null>(null);
  // set when the account copy has been loaded, which is when saving may start
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [roleInfo, setRoleInfo] = useState<{ id: string; role: Role } | null>(null);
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
        // data left on this device by a different account must not leak into this one
        const owner = localStorage.getItem(OWNER_KEY);
        if (owner && owner !== id) resetAll();
        localStorage.setItem(OWNER_KEY, id);
      } catch {
        /* storage blocked */
      }
      try {
        const res = await fetch("/api/user-data");
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { data: unknown; role?: Role };
        if (!alive) return;
        if (body.data) mergeRemote(body.data);
        setRoleInfo({ id, role: body.role === "teacher" ? "teacher" : "student" });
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
  }, [ready, userId, mergeRemote, resetAll, toast]);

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

  return { sync: user ? state : "off", role: userId && roleInfo?.id === userId ? roleInfo.role : "student" };
}

interface AccountCtx {
  user: AccountUser | null;
  pending: boolean;
  sync: SyncState;
  /** from the database; "student" until it is known */
  role: Role;
  /** the one way in: opens the login / sign-up window */
  openAuth: () => void;
  /** the one account window: profile, class, subjects, logout */
  openAccount: () => void;
  openAi: () => void;
  signOut: () => Promise<void>;
}
const Ctx = createContext<AccountCtx | null>(null);

export function useAccount(): AccountCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAccount outside AccountProvider");
  return c;
}

type Panel = "auth" | "account" | "ai" | "data" | null;

/** One place that knows who is signed in, what their role is, and keeps their data saved. */
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const { user, pending } = useUser();
  const { sync, role } = useAccountSync(user);
  const { data, toast } = useStore();
  const [panel, setPanel] = useState<Panel>(null);
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const signOut = useCallback(async () => {
    try {
      // save the last changes before leaving (the regular save waits a moment after each change)
      await fetch("/api/user-data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: dataRef.current }) });
    } catch {
      /* offline: the data stays on this device and is saved on the next sign-in */
    }
    try {
      await authClient.signOut();
      // a full page load on purpose, so nothing of this user's session stays in memory
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch {
      toast("ההתנתקות נכשלה, נסו שוב", "error");
    }
  }, [toast]);

  const value = useMemo<AccountCtx>(
    () => ({
      user,
      pending,
      sync,
      role,
      openAuth: () => setPanel("auth"),
      openAccount: () => setPanel("account"),
      openAi: () => setPanel("ai"),
      signOut,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- user is a new object every render; its id and name say if it changed
    [user?.id, user?.name, user?.email, pending, sync, role, signOut],
  );
  const close = () => setPanel(null);
  return (
    <Ctx.Provider value={value}>
      {children}
      <Modal open={panel === "auth" && !user} onClose={close} title="כניסה לממוקד">
        <AuthForm />
      </Modal>
      {user && (
        <>
          <Modal open={panel === "account"} onClose={close} title="החשבון והפרופיל שלי" wide>
            <AccountPanel user={user} sync={sync} role={role} onAi={() => setPanel("ai")} onData={() => setPanel("data")} onSignOut={signOut} />
          </Modal>
          <AiModal open={panel === "ai"} onClose={close} />
          <DataModal open={panel === "data"} onClose={close} />
        </>
      )}
    </Ctx.Provider>
  );
}

export const SYNC_TEXT: Record<SyncState, string> = {
  off: "",
  loading: "טוען את הנתונים מהחשבון…",
  saving: "שומר בחשבון…",
  synced: "הנתונים שמורים בחשבון ויופיעו בכל מכשיר שתתחברו ממנו.",
  error: "לא הצלחנו לשמור בחשבון כרגע. הנתונים נשמרים במכשיר הזה וננסה שוב בשינוי הבא.",
};

/** The only control in the top bar: name + class. Opens the account window. */
export function UserChip() {
  const { user, sync, openAccount } = useAccount();
  const { data } = useStore();
  if (!user) return null;
  const name = data.profile?.name || user.name || user.email;
  return (
    <button
      onClick={openAccount}
      className="flex max-w-[60vw] items-center gap-2 rounded-lg border border-line bg-card py-1.5 ps-3 pe-1.5 text-sm font-semibold text-ink transition hover:border-brand"
      title="החשבון והפרופיל שלי"
    >
      {sync === "error" && <span className="size-2 shrink-0 rounded-full bg-warn" aria-label="הנתונים לא נשמרו בחשבון" />}
      <span className="truncate">{name}</span>
      {data.profile && <span className="shrink-0 rounded-md bg-brand-soft px-2 py-0.5 font-mono text-xs font-semibold text-brand">{classLabel(data.profile)}</span>}
    </button>
  );
}

function AccountPanel({
  user,
  sync,
  role,
  onAi,
  onData,
  onSignOut,
}: {
  user: AccountUser;
  sync: SyncState;
  role: Role;
  onAi: () => void;
  onData: () => void;
  onSignOut: () => Promise<void>;
}) {
  const { ai, toast } = useStore();
  const [busy, setBusy] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-paper px-4 py-3">
        <div className="min-w-0 flex-1">
          <p dir="ltr" className="truncate text-end text-sm text-muted">
            {user.email}
          </p>
          <p className={`mt-0.5 flex items-center gap-1.5 text-xs ${sync === "error" ? "text-warn" : "text-muted"}`}>
            {sync === "error" ? <CloudOff className="size-3.5 shrink-0" /> : <Cloud className="size-3.5 shrink-0" />}
            {SYNC_TEXT[sync]}
          </p>
        </div>
        <span className="rounded-md border border-line bg-card px-2 py-1 text-xs font-semibold">{role === "teacher" ? "חשבון מורה" : "חשבון תלמיד/ה"}</span>
      </div>

      <section>
        <h3 className="mb-3 font-semibold">שכבה, כיתה ומקצועות</h3>
        <ProfileForm
          defaultName={user.name}
          onSaved={(p) => {
            // one name everywhere: the profile name is also the account name
            if (p.name !== user.name) authClient.updateUser({ name: p.name }).catch(() => toast("השם לא עודכן בחשבון", "error"));
          }}
        />
      </section>

      <section className="border-t border-line pt-5">
        <h3 className="mb-3 font-semibold">חשבון ונתונים</h3>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setPwOpen((v) => !v)} className={btn.secondary} aria-expanded={pwOpen}>
            <KeyRound className="size-4" /> החלפת סיסמה
          </button>
          <button onClick={onAi} className={btn.secondary}>
            <Sparkles className="size-4" /> {ai ? "מודל שפה מחובר" : "חיבור מודל שפה"}
          </button>
          <button onClick={onData} className={btn.secondary}>
            <Database className="size-4" /> גיבוי ושחזור
          </button>
        </div>
        {pwOpen && (
          <div className="mt-3">
            <p className="mb-2 text-xs text-muted">לחשבון עם אימייל וסיסמה. מי שנכנס עם Google מנהל את הסיסמה בחשבון Google.</p>
            <PasswordForm />
          </div>
        )}
      </section>

      <button
        onClick={async () => {
          setBusy(true);
          await onSignOut();
          setBusy(false);
        }}
        disabled={busy}
        className={`${btn.secondary} self-start`}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />} התנתקות
      </button>
    </div>
  );
}

function PasswordForm() {
  const { toast } = useStore();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!current) return setError("כתבו את הסיסמה הנוכחית");
    if (next.length < 8) return setError("הסיסמה החדשה צריכה לפחות 8 תווים");
    setBusy(true);
    try {
      const res = await authClient.changePassword({ currentPassword: current, newPassword: next });
      if (res?.error) throw res.error;
      setCurrent("");
      setNext("");
      toast("הסיסמה הוחלפה");
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };
  return (
    <form onSubmit={save} className="flex max-w-sm flex-col gap-2" noValidate>
      <input type="password" dir="ltr" value={current} onChange={(e) => setCurrent(e.target.value)} className={input} placeholder="הסיסמה הנוכחית" autoComplete="current-password" aria-label="הסיסמה הנוכחית" />
      <input type="password" dir="ltr" value={next} onChange={(e) => setNext(e.target.value)} className={input} placeholder="סיסמה חדשה (לפחות 8 תווים)" autoComplete="new-password" aria-label="סיסמה חדשה" />
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-bad">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={btn.primary}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />} שמירת הסיסמה החדשה
      </button>
    </form>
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
  if (/already|exists/.test(code)) return "כבר יש חשבון עם האימייל הזה. נסו להיכנס";
  if (/password.*(short|weak|length)|too_short/.test(code)) return "הסיסמה קצרה מדי (לפחות 8 תווים)";
  if (/verif/.test(code)) return "צריך לאשר את האימייל. בדקו את תיבת הדואר";
  if (/provider|social|oauth/.test(code)) return "הכניסה עם Google לא זמינה כרגע";
  return "הכניסה נכשלה. בדקו את הפרטים ונסו שוב";
}

/** The one login / sign-up form of the app */
function AuthForm() {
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
      // the shell notices the new session and opens the app
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(null);
  };

  const google = async () => {
    setError(null);
    setBusy("google");
    try {
      // goes to Google and comes back to the landing page, which then opens the app
      const res = await authClient.signIn.social({ provider: "google", callbackURL: `/${window.location.search}` });
      if (res?.error) throw res.error;
    } catch (err) {
      setError(errorText(err));
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 rounded-lg border border-line bg-paper p-1 text-sm font-semibold">
        {(["in", "up"] as const).map((m) => (
          <button key={m} type="button" onClick={() => (setMode(m), setError(null))} className={`rounded-md py-2 ${mode === m ? "bg-card text-ink shadow-sm" : "text-muted"}`}>
            {m === "in" ? "כניסה" : "הרשמה"}
          </button>
        ))}
      </div>

      <button onClick={google} disabled={busy !== null} className={`${btn.secondary} py-3`}>
        {busy === "google" ? <Loader2 className="size-5 animate-spin" /> : <GoogleMark />}
        המשך עם Google
      </button>

      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> או עם אימייל וסיסמה <span className="h-px flex-1 bg-line" />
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
          {mode === "up" ? "יצירת חשבון" : "כניסה"}
        </button>
        {mode === "up" && <p className="text-xs text-muted">אחרי ההרשמה תבחרו שכבה, כיתה ומקצועות בגרות.</p>}
      </form>
    </div>
  );
}

function GoogleMark() {
  return (
    <span aria-hidden className="grid size-5 place-items-center rounded-full border border-line bg-white text-xs font-bold text-brand">
      G
    </span>
  );
}
