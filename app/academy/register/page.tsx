"use client";
import { to } from "@/lib/lms/nav";
import Link from "@/components/lms/Link";
import { useState } from "react";
import { api } from "@/lib/lms/api";
import { Field, Notice, Split } from "@/components/lms/ui";
import SiteSignIn from "@/components/lms/SiteSignIn";

const isChild = (date: string) => {
  if (!date) return false;
  const limit = new Date(); limit.setFullYear(limit.getFullYear() - 18);
  return new Date(date) > limit;
};

export default function Register() {
  const [birthDate, setBirthDate] = useState("");
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [busy, setBusy] = useState(false);
  const child = isChild(birthDate);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "");
    try {
      const result = await api<{ status: string }>("/auth/register", "POST", {
        firstName: text("firstName"), lastName: text("lastName"), birthDate, password: text("password"),
        acceptTerms: f.get("acceptTerms") === "on",
        ...(child
          ? { username: text("username"), guardian: { name: text("guardianName"), relationship: text("relationship"), email: text("guardianEmail") } }
          : { email: text("email") }),
      });
      if (result.status === "pending_guardian") setWaiting(true);
      else location.assign(to("/dashboard"));
    } catch (err) {
      setError((err as Error).message); setBusy(false);
    }
  }

  if (waiting) return <div className="narrow"><Notice>Almost there. We have sent your parent or guardian a link. You can sign in after they give consent.</Notice></div>;

  return (
    <Split logo heading="Your pass starts here." note="Under 18? A parent or guardian says yes before your account opens.">
    <form onSubmit={submit} className="grid max-w-md gap-5">
      <h1 className="text-3xl font-semibold">Create a learner account</h1>
      {error && <Notice tone="error">{error}</Notice>}
      <SiteSignIn />
      <Field label="First name" name="firstName" required />
      <Field label="Last name" name="lastName" required />
      <Field label="Date of birth" name="birthDate" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required />
      {child ? (
        <>
          <Field label="Choose a username" name="username" autoComplete="username" required />
          <fieldset className="card grid gap-4">
            <legend className="px-1 font-semibold">Your parent or guardian</legend>
            <Field label="Their full name" name="guardianName" required />
            <Field label="Relationship to you" name="relationship" required />
            <Field label="Their email" name="guardianEmail" type="email" required />
          </fieldset>
        </>
      ) : (
        <Field label="Email" name="email" type="email" autoComplete="email" required />
      )}
      <Field label="Password (at least 10 characters)" name="password" type="password" autoComplete="new-password" minLength={10} required />
      <label className="flex gap-3"><input type="checkbox" name="acceptTerms" required /> <span>I accept the <Link href="/terms" target="_blank" className="link">terms</Link> and <Link href="/privacy" target="_blank" className="link">privacy notice</Link> (drafts, waiting for ROTAGI approval).</span></label>
      <button className="btn" disabled={busy}>Create account →</button>
      <p className="border-t border-line pt-5 text-sm">Already have an account? <Link href="/login" className="link">Sign in</Link></p>
    </form>
    </Split>
  );
}
