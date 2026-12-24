"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api, useApi } from "@/lib/lms/api";
import { Loading, Notice } from "@/components/lms/ui";

export default function Consent() {
  const { token } = useParams<{ token: string }>();
  const { data, error } = useApi<{ childFirstName: string; guardianName: string; policyVersion: string }>(`/guardian/consent/${token}`);
  const [read, setRead] = useState(false);
  const [outcome, setOutcome] = useState("");
  const [problem, setProblem] = useState("");

  const answer = (agree: boolean) =>
    api<{ status: string }>(`/guardian/consent/${token}`, "POST", { agree }).then((r) => setOutcome(r.status)).catch((e) => setProblem(e.message));

  if (outcome) return <div className="narrow"><Notice>{outcome === "granted" ? "Thank you. Consent is recorded and the learner can now sign in. We sent you a link to withdraw it at any time." : "You declined. The account stays closed."}</Notice></div>;
  if (!data) return <Loading error={error} />;
  return (
    <div className="narrow grid gap-5">
      <h1 className="title">Parent or guardian consent</h1>
      <p>{data.guardianName}, an account was requested for <strong>{data.childFirstName}</strong> to learn with ROTAGI.</p>
      <Notice>DRAFT wording ({data.policyVersion}). It must be replaced with text approved by the Child Protection Officer before any real child uses this.</Notice>
      <p>We keep the learner’s name, date of birth, sign-in details, lesson progress, quiz results and certificates, so they can learn and be recognised for it. You can withdraw consent at any time.</p>
      <label className="flex gap-3"><input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} /> I am this child’s parent or guardian and I have read the above.</label>
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="flex flex-wrap gap-3">
        <button className="btn" disabled={!read} onClick={() => answer(true)}>I give consent</button>
        <button className="btn-quiet" onClick={() => answer(false)}>I do not consent</button>
      </div>
    </div>
  );
}
