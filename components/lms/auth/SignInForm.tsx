"use client";
import NextLink from "next/link";
import { useState } from "react";
import { to } from "@/lib/lms/nav";
import Link from "@/components/lms/Link";
import { api, ApiError } from "@/lib/lms/api";
import { apiFetch } from "@/lib/api";
import { setAccessToken, setRefreshToken } from "@/lib/token.service";
import { siteSignIn } from "@/lib/lms/site";
import { Field, Notice, Split } from "@/components/lms/ui";
import SiteSignIn from "@/components/lms/SiteSignIn";

// rotagif.com's main-site staff roles. They work in the website's own admin area, not the academy.
const SITE_STAFF = ["admin", "content_manager", "cohort_manager"];
type SiteLogin = { data?: { accessToken?: string; refreshToken?: string; user?: { email?: string; firstName?: string; lastName?: string; roles?: string[] }; program?: { slug?: string } } };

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
      // Not an academy account: try rotagif.com with the same email and password.
      if (e2.status === 401 && form.login.includes("@") && (await siteLogin(form.login, form.password))) return;
      setError(e2.message); setBusy(false);
    }
  }

  // Returns true when it has taken over (signed in, or shown its own message).
  async function siteLogin(email: string, password: string) {
    let r: SiteLogin;
    try {
      r = await apiFetch<SiteLogin>("/auth/login", { method: "POST", body: { email: email.trim(), password }, accessToken: undefined });
    } catch (err) {
      const message = (err as Error).message || "";
      // Only rotagif.com's own account messages (unverified email, no programme, disabled) are shown. Wrong details, or
      // rotagif.com being unreachable, fall back to the academy's "Wrong sign-in details".
      if (!/verify|enrol|programme|program|disabled/i.test(message)) return false;
      setError(message); setBusy(false);
      return true;
    }
    const { accessToken, refreshToken, user, program } = r.data ?? {};
    if (!accessToken) return false;
    setAccessToken(accessToken);
    if (refreshToken) setRefreshToken(refreshToken);
    if (user?.email) localStorage.setItem("userEmail", user.email);
    if (user?.firstName) localStorage.setItem("userFullName", `${user.firstName} ${user.lastName ?? ""}`.trim());
    if (program?.slug) localStorage.setItem("lastProgramSlug", program.slug);
    if (user?.roles?.some((role) => SITE_STAFF.includes(role))) { location.assign("/admin/dashboard"); return true; }
    try {
      const done = await siteSignIn<unknown>();
      if ("needsProfile" in done) location.assign(to("/join"));
      else if (done.status === "pending_guardian") { setNote("Waiting for your parent or guardian to give consent. You can come in once they say yes."); setBusy(false); }
      else location.assign(to("/dashboard"));
    } catch (err) {
      setError((err as Error).message); setBusy(false);
    }
    return true;
  }

  return (
    <Split logo heading="Welcome back." note="Your lessons are where you left them.">
      <form onSubmit={submit} className="grid max-w-sm gap-5">
        <h1 className="text-3xl font-semibold">Sign in</h1>
        {error && <Notice tone="error">{error}</Notice>}
        {note && <Notice>{note}</Notice>}
        <SiteSignIn />
        <Field label="Email or username" name="login" autoComplete="username" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        {needCode && <Field label="Authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" required />}
        <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in →"}</button>
        <div className="grid gap-1.5 text-sm">
          <Link href="/forgot" className="link justify-self-start">Forgot your password?</Link>
          <NextLink href="/forgotpassword" className="justify-self-start text-xs text-ink/75 hover:text-brand-dark">Signed up on rotagif.com before the academy? Reset that password here</NextLink>
        </div>
        <p className="border-t border-line pt-5 text-sm">New here? <NextLink href="/signup" className="link">Create an account</NextLink></p>
        <p className="text-xs text-ink/75">Staff of the main website sign in at <NextLink href="/admin/login" className="underline hover:text-brand-dark">the admin sign-in</NextLink>.</p>
        {/* There is no footer on this page, so its safety and legal links live here. */}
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
