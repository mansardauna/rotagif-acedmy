"use client";
import { go } from "@/lib/cohort/nav";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api, useApi } from "@/lib/cohort/api";
import { Field, Loading, Notice, Split } from "@/components/cohort/ui";

type Details = { firstName: string; cohort: string; needsUsername: boolean; email: string | null; existingAccount: boolean };

// Accounts are only made here, from a confirmed place (there is no open sign-up).
export default function Activate() {
  const { token } = useParams<{ token: string }>();
  const { data, error } = useApi<Details>(`/auth/activate/${token}`);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data) return <Loading error={error} />;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!data!.existingAccount && f.get("password") !== f.get("again")) return setProblem("The two passwords do not match");
    setBusy(true); setProblem("");
    try {
      await api(`/auth/activate/${token}`, "POST", { ...(!data!.existingAccount && { password: f.get("password") }), ...(data!.needsUsername && { username: f.get("username") }), acceptTerms: f.get("acceptTerms") === "on" });
      go("/dashboard");
    } catch (err) { setProblem((err as Error).message); setBusy(false); }
  }

  return (
    <Split heading={`Welcome, ${data.firstName}.`} note={`Your place in ${data.cohort} is confirmed. Set up your account to get started.`}>
      <form onSubmit={submit} className="grid max-w-sm gap-5">
        <h1 className="text-3xl">Set up your account</h1>
        {data.existingAccount && <Notice>You already have a ROTAGI account with {data.email}. This cohort will be added to it; keep using your current password.</Notice>}
        {data.email && !data.existingAccount && <p>You will sign in with <b>{data.email}</b>.</p>}
        {data.needsUsername && <Field label="Choose a username" name="username" autoComplete="username" pattern="[a-zA-Z0-9._\-]{3,30}" required />}
        {!data.existingAccount && (
          <>
            <Field label="Choose a password (at least 10 characters)" name="password" type="password" autoComplete="new-password" minLength={10} required />
            <Field label="Type it again" name="again" type="password" autoComplete="new-password" required />
          </>
        )}
        <label className="flex gap-3 text-sm"><input type="checkbox" name="acceptTerms" required /> I agree to the cohort rules and the code of conduct.</label>
        {problem && <Notice tone="error">{problem}</Notice>}
        <button className="btn" disabled={busy}>Finish</button>
      </form>
    </Split>
  );
}
