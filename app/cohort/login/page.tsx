"use client";
import { go } from "@/lib/cohort/nav";
import Link from "@/components/cohort/Link";
import { useState } from "react";
import { api, ApiError } from "@/lib/cohort/api";
import { Field, Notice, Split } from "@/components/cohort/ui";

export default function Login() {
  const [error, setError] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await signIn(Object.fromEntries(new FormData(e.currentTarget)));
  }
  async function signIn(form: Record<string, unknown>) {
    setBusy(true); setError("");
    try {
      const { user } = await api<{ user: { mfaRequired: boolean } }>("/auth/login", "POST", form);
      go(user.mfaRequired ? "/security" : "/dashboard");
    } catch (err) {
      const e2 = err as ApiError;
      if (e2.body.mfaCodeNeeded) setNeedCode(true);
      setError(e2.message); setBusy(false);
    }
  }

  return (
    <Split heading="Welcome back." note="Your sessions, tasks and project are where you left them.">
    <form onSubmit={submit} className="grid max-w-sm gap-5">
      <div><p className="kicker">ROTAGI Cohorts</p><h1 className="mt-2 text-3xl">Sign in to your cohort</h1><p className="mt-2 text-sm">Use the account you set up when your place was confirmed.</p></div>
      {error && <Notice tone="error">{error}</Notice>}
      <Field label="Email or username" name="login" autoComplete="username" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      {needCode && <Field label="Authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" required />}
      <button className="btn" disabled={busy}>Sign in →</button>
      <Link href="/forgot" className="link justify-self-start">Forgot your password?</Link>
      {DEV_PASSWORD && <TestAccounts busy={busy} onPick={(login) => signIn({ login, password: DEV_PASSWORD })} />}
      <p className="border-t border-line pt-5 text-sm">Not in a cohort yet? <Link href="/#cohorts" className="link">See cohorts and apply</Link></p>
    </form>
    </Split>
  );
}

// Local development only: one-click sign-in as each seeded test account (server/src/seed.js in the cohort portal repo).
// Shows only under `next dev` and only when NEXT_PUBLIC_COHORT_DEV_PASSWORD is set in the untracked .env.local,
// so it never appears on the live site. Staff two-step sign-in still applies unless the local API exempts it.
const DEV_PASSWORD = process.env.NODE_ENV === "development" ? process.env.NEXT_PUBLIC_COHORT_DEV_PASSWORD ?? "" : "";
const TEST_ACCOUNTS = [
  ["testlearner", "Participant"], ["testadmin", "Administrator"], ["testmanager", "Programme Manager"],
  ["testfacilitator", "Facilitator"], ["testeditor", "Content Editor"], ["testviewer", "Report Viewer"],
  ["testsafeguard", "Child Protection"], ["testfinance", "Finance"],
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
