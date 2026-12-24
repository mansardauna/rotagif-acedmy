"use client";
import { go } from "@/lib/cohort/nav";
import DemoAccounts from "@/components/ui/DemoAccounts";
import { COHORT_DEMO_PASSWORD } from "@/lib/demoLogins";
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
      {COHORT_DEMO_PASSWORD && <DemoAccounts accounts={TEST_ACCOUNTS} password={COHORT_DEMO_PASSWORD} busy={busy} onPick={(login) => signIn({ login, password: COHORT_DEMO_PASSWORD })} note="Staff accounts skip the authenticator step only where the test API allows it." />}
      <p className="border-t border-line pt-5 text-sm">Not in a cohort yet? <Link href="/#cohorts" className="link">See cohorts and apply</Link></p>
    </form>
    </Split>
  );
}

// Demo accounts for testers: the seeded test accounts, shown when lib/demoLogins.ts turns demo sign-in on.
const TEST_ACCOUNTS = [
  ["testlearner", "Participant"], ["testadmin", "Administrator"], ["testmanager", "Programme Manager"],
  ["testfacilitator", "Facilitator"], ["testeditor", "Content Editor"], ["testviewer", "Report Viewer"],
  ["testsafeguard", "Child Protection"], ["testfinance", "Finance"],
] as const;
