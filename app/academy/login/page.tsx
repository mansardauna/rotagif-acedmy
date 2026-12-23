"use client";
import { to } from "@/lib/lms/nav";
import Link from "@/components/lms/Link";
import { useState } from "react";
import { api, ApiError } from "@/lib/lms/api";
import { Field, Notice, Split } from "@/components/lms/ui";
import SiteSignIn from "@/components/lms/SiteSignIn";

export default function Login() {
  const [error, setError] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await signIn(Object.fromEntries(new FormData(e.currentTarget)));
  }

  async function signIn(form: Record<string, FormDataEntryValue>) {
    setBusy(true); setError("");
    try {
      const { user } = await api<{ user: { mfaRequired: boolean } }>("/auth/login", "POST", form);
      location.assign(to(user.mfaRequired ? "/security" : "/dashboard"));
    } catch (err) {
      const e2 = err as ApiError;
      if (e2.body.mfaCodeNeeded) setNeedCode(true);
      setError(e2.message); setBusy(false);
    }
  }

  return (
    <Split logo heading="Welcome back." note="Your lessons are where you left them.">
    <form onSubmit={submit} className="grid max-w-sm gap-5">
      <h1 className="text-3xl font-semibold">Sign in</h1>
      {error && <Notice tone="error">{error}</Notice>}
      <SiteSignIn />
      <Field label="Email or username" name="login" autoComplete="username" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      {needCode && <Field label="Authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" required />}
      <button className="btn" disabled={busy}>Sign in →</button>
      <Link href="/forgot" className="link justify-self-start">Forgot your password?</Link>
      <p className="border-t border-line pt-5 text-sm">New here? <Link href="/register" className="link">Create an account</Link></p>
      {/* The footer is hidden on this page, so its safety and legal links live here. */}
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/75">
        <Link href="/concern" className="hover:text-brand-dark">Report a concern</Link>
        <Link href="/terms" className="hover:text-brand-dark">Terms</Link>
        <Link href="/privacy" className="hover:text-brand-dark">Privacy</Link>
      </p>
      {DEV_PASSWORD && <TestAccounts busy={busy} onPick={(login) => signIn({ login, password: DEV_PASSWORD })} />}
    </form>
    </Split>
  );
}

// Local development only: one-click sign-in as each seeded test account (server/src/seed.js in the LMS repo).
// Shows only under `next dev` and only when NEXT_PUBLIC_LMS_DEV_PASSWORD is set in the untracked .env.local,
// so it never appears on the live site.
const DEV_PASSWORD = process.env.NODE_ENV === "development" ? process.env.NEXT_PUBLIC_LMS_DEV_PASSWORD ?? "" : "";
const TEST_ACCOUNTS = [
  ["testlearner", "Learner"], ["testinstructor", "Instructor"], ["testapprover", "Course Approver"],
  ["testadmin", "Administrator"], ["testsafeguard", "Child Protection"], ["testviewer", "Report Viewer"],
] as const;

function TestAccounts({ busy, onPick }: { busy: boolean; onPick: (login: string) => void }) {
  return (
    <fieldset className="grid gap-3 rounded-xl border border-dashed border-brand/40 bg-blush p-4">
      <legend className="px-1 text-xs font-semibold uppercase tracking-[0.12em] text-brand-dark">Local test accounts</legend>
      <p className="text-xs text-ink/80">Development only. Sign in as any role in one click.</p>
      <div className="flex flex-wrap gap-2">
        {TEST_ACCOUNTS.map(([login, role]) => (
          <button key={login} type="button" disabled={busy} onClick={() => onPick(login)} className="pill">{role}</button>
        ))}
      </div>
    </fieldset>
  );
}
