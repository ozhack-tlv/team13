"use client";

import { Cloud, CloudOff, KeyRound, Loader2, LogIn, LogOut, Save, UserRound } from "lucide-react";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { classLabel } from "@/lib/gm/profile";
import { useStore } from "@/lib/gm/store";
import { errorText, SYNC_TEXT, useAccount } from "./Account";
import { ProfileForm } from "./Profile";
import { btn, Card, input, SectionTitle } from "./ui";

/** Settings screen: account details, class and subjects, password. For signed-in users. */
export function Settings() {
  const { user, pending, sync, openAccount } = useAccount();
  const { data, toast, go } = useStore();

  if (pending) return <div className="grid h-64 place-items-center text-muted">טוען…</div>;

  if (!user) {
    return (
      <div>
        <SectionTitle kicker="הגדרות" title="ההגדרות שמורות לחשבון שלכם" sub="התחברו כדי לשנות כיתה, מקצועות ופרטי חשבון, ולשמור אותם לכל מכשיר." />
        <Card className="mx-auto max-w-lg p-8 text-center">
          <LogIn className="mx-auto mb-3 size-10 text-brand" />
          <p className="mb-5 text-muted">עמוד ההגדרות פתוח למשתמשים מחוברים. ההתחברות לוקחת כמה שניות, עם Google או עם אימייל וסיסמה.</p>
          <button onClick={openAccount} className={`${btn.primary} px-6 py-3`}>
            <LogIn className="size-5" /> התחברות
          </button>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <SectionTitle
        kicker="הגדרות"
        title="החשבון, הכיתה והמקצועות שלכם"
        sub={data.profile ? `כרגע האתר מותאם ל${classLabel(data.profile)}. כל שינוי כאן נשמר בחשבון.` : "עוד לא בחרתם כיתה ומקצועות. מלאו את הפרטים למטה."}
      />

      <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <UserRound className="size-5 text-brand" /> כיתה ומקצועות
          </h2>
          <ProfileForm inline onDone={() => {}} />
        </Card>

        <div className="flex flex-col gap-5">
          <Card className="p-5 sm:p-6">
            <h2 className="mb-3 text-lg font-bold">החשבון</h2>
            <p dir="ltr" className="mb-3 truncate rounded-xl bg-paper px-3 py-2 text-end text-sm text-muted">
              {user.email}
            </p>
            <NameForm key={user.name} current={user.name} />
            <p className={`mt-4 flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm ${sync === "error" ? "bg-amber-50 text-warn" : "bg-brand-soft text-brand"}`}>
              {sync === "error" ? <CloudOff className="mt-0.5 size-4 shrink-0" /> : <Cloud className="mt-0.5 size-4 shrink-0" />}
              {SYNC_TEXT[sync]}
            </p>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-bold">
              <KeyRound className="size-5 text-brand" /> החלפת סיסמה
            </h2>
            <p className="mb-3 text-xs text-muted">רלוונטי לחשבון עם אימייל וסיסמה. מי שמתחבר עם Google מנהל את הסיסמה בחשבון Google.</p>
            <PasswordForm />
          </Card>

          <button
            onClick={async () => {
              try {
                await authClient.signOut();
                toast("התנתקתם. הנתונים נשארים שמורים בחשבון.", "info");
                go("home");
              } catch {
                toast("ההתנתקות נכשלה, נסו שוב", "error");
              }
            }}
            className={btn.secondary}
          >
            <LogOut className="size-4" /> התנתקות
          </button>
        </div>
      </div>
    </div>
  );
}

function NameForm({ current }: { current: string }) {
  const { toast } = useStore();
  const [name, setName] = useState(current);
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return toast("כתבו שם (לפחות 2 תווים)", "error");
    setBusy(true);
    try {
      const res = await authClient.updateUser({ name: name.trim() });
      if (res?.error) throw res.error;
      toast("השם בחשבון עודכן");
    } catch (err) {
      toast(errorText(err), "error");
    }
    setBusy(false);
  };
  return (
    <form onSubmit={save} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">השם בחשבון</span>
        <input value={name} onChange={(e) => setName(e.target.value)} className={input} maxLength={40} autoComplete="name" />
      </label>
      <button type="submit" disabled={busy || name.trim() === current} className={btn.secondary}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} שמירת השם
      </button>
    </form>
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
    <form onSubmit={save} className="flex flex-col gap-2" noValidate>
      <input type="password" dir="ltr" value={current} onChange={(e) => setCurrent(e.target.value)} className={input} placeholder="הסיסמה הנוכחית" autoComplete="current-password" aria-label="הסיסמה הנוכחית" />
      <input type="password" dir="ltr" value={next} onChange={(e) => setNext(e.target.value)} className={input} placeholder="סיסמה חדשה (לפחות 8 תווים)" autoComplete="new-password" aria-label="סיסמה חדשה" />
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-bad">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={btn.secondary}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />} החלפת סיסמה
      </button>
    </form>
  );
}
