"use client";
import NextLink from "next/link";
import DemoAccounts from "@/components/ui/DemoAccounts";
import { LMS_DEMO_PASSWORD } from "@/lib/demoLogins";
import { useState } from "react";
import { to } from "@/lib/lms/nav";
import Link from "@/components/lms/Link";
import { api, ApiError } from "@/lib/lms/api";
import { Field, Notice, Split } from "@/components/lms/ui";


// One sign-in page for everyone (rotagif.com/login). It tries the academy account first, then a rotagif.com account
// with the same email, so people who signed up on either one get in with the details they already have.
export default function SignInForm() {
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await signIn(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>);
  }

  async function signIn(form: Record<string, string>) {
    setBusy(true); setError(""); setNote("");
    try {
      const { user } = await api<{ user: { mfaRequired: boolean } }>("/auth/login", "POST", form);
      return location.assign(to(user.mfaRequired ? "/security" : "/dashboard"));
    } catch (err) {
      const e2 = err as ApiError;
      if (e2.body.mfaCodeNeeded) { setNeedCode(true); setError(e2.message); return setBusy(false); }
      setError(e2.message); setBusy(false);
    }
  }

  return (
    <Split logo heading="Welcome back." note="Your lessons are where you left them.">
      <form onSubmit={submit} className="grid max-w-sm gap-5">
        <h1 className="text-3xl font-semibold">Sign in</h1>
        {error && <Notice tone="error">{error}</Notice>}
        {note && <Notice>{note}</Notice>}
        <Field label="Email or username" name="login" autoComplete="username" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        {needCode && <Field label="Authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" required />}
        <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in →"}</button>
        <div className="grid gap-1.5 text-sm">
          <Link href="/forgot" className="link justify-self-start">Forgot your password?</Link>
        </div>
        <p className="border-t border-line pt-5 text-sm">New here? <NextLink href="/signup" className="link">Create an account</NextLink></p>
        {/* There is no footer on this page, so its safety and legal links live here. */}
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/75">
          <Link href="/concern" className="hover:text-brand-dark">Report a concern</Link>
          <Link href="/terms" className="hover:text-brand-dark">Terms</Link>
          <Link href="/privacy" className="hover:text-brand-dark">Privacy</Link>
        </p>
        {LMS_DEMO_PASSWORD && <DemoAccounts accounts={TEST_ACCOUNTS} password={LMS_DEMO_PASSWORD} busy={busy} onPick={(login) => signIn({ login, password: LMS_DEMO_PASSWORD })} />}
      </form>
    </Split>
  );
}

// Demo accounts for testers: the seeded test accounts, shown when lib/demoLogins.ts turns demo sign-in on.
const TEST_ACCOUNTS = [
  ["testlearner", "Learner"], ["testinstructor", "Instructor"], ["testapprover", "Course Approver"],
  ["testadmin", "Administrator"], ["testsafeguard", "Child Protection"], ["testviewer", "Report Viewer"],
] as const;
