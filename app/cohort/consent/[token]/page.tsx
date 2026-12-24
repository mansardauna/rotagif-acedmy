"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api, useApi } from "@/lib/cohort/api";
import { day, money } from "@/lib/cohort/format";
import { Loading, Notice } from "@/components/cohort/ui";

type Request = {
  scope: "participation" | "showcase";
  showcase: { page: { displayName: string; title: string; problem: string; solution: string; skills: string[]; demoUrl?: string } } | null;
  childFirstName: string; guardianName: string; cohort: string; programme: string; startsOn: string; endsOn: string;
  fee: { amount: number; currency: string } | null; policyVersion: string;
};

export default function Consent() {
  const { token } = useParams<{ token: string }>();
  const { data, error } = useApi<Request>(`/guardian/consent/${token}`);
  const [read, setRead] = useState(false);
  const [outcome, setOutcome] = useState("");
  const [problem, setProblem] = useState("");

  const answer = (agree: boolean) =>
    api<{ status: string }>(`/guardian/consent/${token}`, "POST", { agree }).then((r) => setOutcome(r.status)).catch((e) => setProblem(e.message));

  if (outcome) {
    const said: Record<string, string> = {
      granted: "Thank you. Your consent is recorded. We emailed you a link to withdraw it at any time.",
      declined: "You did not give consent. Nothing more will happen with this request.",
    };
    return <div className="narrow"><Notice>{said[outcome] ?? "Thank you. Your answer is recorded."}</Notice></div>;
  }
  if (!data) return <Loading error={error} />;
  const page = data.showcase?.page;
  return (
    <div className="narrow grid gap-5">
      <h1 className="title">{data.scope === "showcase" ? "Permission to show a project publicly" : "Parent or guardian consent"}</h1>
      <Notice>DRAFT wording ({data.policyVersion}). It must be replaced with text approved by the Child Protection Officer before any real child uses this.</Notice>
      {data.scope === "participation" ? (
        <>
          <p>{data.guardianName}, <b>{data.childFirstName}</b> has applied to join <b>{data.cohort}</b> ({data.programme}), running {day(data.startsOn)} to {day(data.endsOn)}.</p>
          <p>Sessions are live online with ROTAGI facilitators. We keep {data.childFirstName}&apos;s name, date of birth, sign-in details, attendance, work and project, to run the cohort and recognise what they achieve. Their account uses a username, not an email address.</p>
          {data.fee && <p>If a place is offered, there is an acceptance fee of {money(data.fee.amount, data.fee.currency)}. A waiver can be requested.</p>}
          <p>You can withdraw consent at any time with the link we email you. Their access then closes straight away.</p>
        </>
      ) : page && (
        <>
          <p>{data.guardianName}, <b>{data.childFirstName}</b> would like their final project shown on a public ROTAGI page. This is exactly what would be shown:</p>
          <div className="card grid gap-2">
            <p className="text-xl text-plum">{page.title}</p>
            <p>Shown as: <b>{page.displayName}</b></p>
            <p><b>Problem:</b> {page.problem}</p>
            <p><b>What they built:</b> {page.solution}</p>
            <p><b>Skills:</b> {page.skills.join(", ")}</p>
            {page.demoUrl && <p><b>Demo link:</b> {page.demoUrl}</p>}
          </div>
          <p>The page is not listed in search engines. You or {data.childFirstName} can take it down at any time.</p>
        </>
      )}
      <label className="flex gap-3"><input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} /> I am this young person&apos;s parent or guardian and I have read the above.</label>
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="flex flex-wrap gap-3">
        <button className="btn" disabled={!read} onClick={() => answer(true)}>I give consent</button>
        <button className="btn-quiet" onClick={() => answer(false)}>I do not consent</button>
      </div>
    </div>
  );
}
