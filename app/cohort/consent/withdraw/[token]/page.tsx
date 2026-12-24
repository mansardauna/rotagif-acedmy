"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/cohort/api";
import { Notice } from "@/components/cohort/ui";

export default function Withdraw() {
  const { token } = useParams<{ token: string }>();
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState("");
  if (done) return <div className="narrow"><Notice>Consent withdrawn. The account is now closed to sign-in.</Notice></div>;
  return (
    <div className="narrow grid gap-5">
      <h1 className="title">Withdraw consent</h1>
      <p>The learner will be signed out and will not be able to sign in.</p>
      {problem && <Notice tone="error">{problem}</Notice>}
      <button className="btn" onClick={() => api(`/guardian/withdraw/${token}`, "POST", {}).then(() => setDone(true)).catch((e) => setProblem(e.message))}>Withdraw consent</button>
    </div>
  );
}
