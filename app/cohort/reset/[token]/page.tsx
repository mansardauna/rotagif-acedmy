"use client";
import Link from "@/components/cohort/Link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/cohort/api";
import { Field, Notice } from "@/components/cohort/ui";

export default function Reset() {
  const { token } = useParams<{ token: string }>();
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState("");
  if (done) return <div className="narrow"><Notice>Password updated. <Link href="/login" className="link">Sign in</Link></Notice></div>;
  return (
    <form
      className="narrow grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        api("/auth/reset-password", "POST", { token, password: new FormData(e.currentTarget).get("password") })
          .then(() => setDone(true)).catch((x) => setProblem(x.message));
      }}
    >
      <h1 className="title">Choose a new password</h1>
      {problem && <Notice tone="error">{problem}</Notice>}
      <Field label="New password (at least 10 characters)" name="password" type="password" autoComplete="new-password" minLength={10} required />
      <button className="btn">Update password</button>
    </form>
  );
}
