"use client";
import { useState } from "react";
import { useAdmin } from "@/context/AdminContext";
import { programs } from "@/data/programs";
import { Field, Loading, Notice } from "./ui";

// The earlier cohort portals (shared PIN, uploaded attendance and certificate lists) live on the main
// rotagif.com API, which has its own staff accounts. This asks for that admin sign-in once, then shows the tools.
export default function LegacyGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, login, user, logout } = useAdmin();
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  if (isLoading) return <Loading />;
  const allowed = user?.roles?.some((r) => r === "admin" || r === "cohort_manager");
  if (isAuthenticated && allowed) {
    return (
      <div className="grid gap-4">
        <p className="text-sm">Signed in to the website admin as <b className="text-plum">{user?.email}</b>. <button className="link" onClick={logout}>Sign out of it</button></p>
        {children}
      </div>
    );
  }
  async function submit(form: { email: string; password: string }) {
    setBusy(true); setProblem("");
    const ok = await login(form.email, form.password, programs[0].slug!);
    if (!ok) setProblem("That email and password did not work for the website admin.");
    setBusy(false);
  }
  return (
    <form className="panel grid max-w-md gap-4" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      submit({ email: String(f.get("email")), password: String(f.get("password")) });
    }}>
      <div>
        <h2 className="text-base font-semibold">Sign in to the website admin</h2>
        <p className="mt-1 text-sm">These tools belong to the main rotagif.com admin, so they need that account (an administrator or cohort manager), not your cohort portal account.</p>
      </div>
      {isAuthenticated && !allowed && <Notice tone="error">Your website account cannot manage cohort portals.</Notice>}
      {problem && <Notice tone="error">{problem}</Notice>}
      <Field label="Email" name="email" type="email" autoComplete="username" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      <button className="btn justify-self-start" disabled={busy}>Sign in</button>
      {DEV_PASSWORD && (
        <button type="button" className="pill justify-self-start" disabled={busy} onClick={() => submit({ email: "testadmin@example.test", password: DEV_PASSWORD })}>Local test: website admin</button>
      )}
    </form>
  );
}

// Local development only, as on the cohort sign-in page: the made-up admin created by the local main API launcher.
const DEV_PASSWORD = process.env.NODE_ENV === "development" ? process.env.NEXT_PUBLIC_COHORT_DEV_PASSWORD ?? "" : "";
