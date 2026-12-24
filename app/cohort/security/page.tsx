"use client";
import { to } from "@/lib/cohort/nav";
import { useState } from "react";
import { api } from "@/lib/cohort/api";
import { Field, Notice } from "@/components/cohort/ui";

export default function Security() {
  const [secret, setSecret] = useState("");
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState("");
  if (done) return <div className="narrow"><Notice>Two-step sign-in is on. You will be asked for a code each time you sign in. <a href={to("/dashboard")} className="link">Go to your dashboard</a></Notice></div>;
  return (
    <div className="narrow grid gap-5">
      <h1 className="title">Two-step sign-in</h1>
      <p>Required for staff accounts. You need an authenticator app on your phone.</p>
      {problem && <Notice tone="error">{problem}</Notice>}
      {!secret ? (
        <button className="btn" onClick={() => api<{ secret: string }>("/auth/mfa/setup", "POST", {}).then((r) => setSecret(r.secret)).catch((e) => setProblem(e.message))}>Start setup</button>
      ) : (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            api("/auth/mfa/confirm", "POST", { code: new FormData(e.currentTarget).get("code") })
              .then(() => setDone(true)).catch((x) => setProblem(x.message));
          }}
        >
          <p>Add this key to your authenticator app:</p>
          <code className="card break-all">{secret}</code>
          <Field label="6-digit code" name="code" inputMode="numeric" autoComplete="one-time-code" required />
          <button className="btn">Confirm</button>
        </form>
      )}
    </div>
  );
}
