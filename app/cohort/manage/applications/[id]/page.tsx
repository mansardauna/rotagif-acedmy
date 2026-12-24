"use client";
import Link from "@/components/cohort/Link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useAction, useApi } from "@/lib/cohort/api";
import { day, label, money, when } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Field, Loading, Notice, Pill } from "@/components/cohort/ui";

type Detail = {
  application: {
    id: string; reference: string; cohort: { id: string; name: string; questions: { key: string; label: string }[] };
    firstName: string; lastName: string; email?: string; phone?: string; birthDate: string; child: boolean;
    guardian: { name: string; relationship: string; email: string } | null; answers: Record<string, string>;
    status: string; next: string[]; duplicateOf: string | null;
    offer: { amount: number; currency: string; dueAt: string | null } | null;
    waiver: { requestedAt: string; reason: string; decidedAt?: string; approved?: boolean; note?: string } | null;
    enrolled: boolean; history: { type: string; note?: string; at: string; by: string | null }[];
  };
  applicantSees: { guardianConsent: string; canPay: boolean };
  possibleDuplicates: { id: string; reference: string; cohort: string; name: string; status: string; submittedAt: string }[];
  consents: { id: string; scope: string; giverName: string; relationship: string; method: string; grantedAt: string; withdrawnAt: string | null; policyVersion: string }[];
  payments: { reference: string; status: string; amount: number; currency: string; paidAt: string | null; createdAt: string }[];
};

// What each decision is called on the button, and whether the applicant must be given a reason.
const ACTIONS: Record<string, { text: string; reason?: boolean }> = {
  shortlisted: { text: "Shortlist" },
  offered: { text: "Offer a place" },
  waitlisted: { text: "Put on the waiting list" },
  info_requested: { text: "Ask for more information", reason: true },
  declined: { text: "Decline", reason: true },
  withdrawn: { text: "Withdraw the place", reason: true },
};

export default function ApplicationDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<Detail>(`/manage/applications/${id}`);
  const { run, problem, busy } = useAction();
  const [to, setTo] = useState("");
  const [said, setSaid] = useState("");
  if (!data) return <Loading error={error} />;
  const a = data.application;
  const done = (text: string) => (ok: unknown) => { if (ok) { setSaid(text); setTo(""); reload(); } };

  return (
    <>
      <PageHead title={`${a.firstName} ${a.lastName}`} crumbs={[{ href: "/manage", label: "Cohorts" }, { href: `/manage/${a.cohort.id}?tab=applications`, label: a.cohort.name }]} note={<>{a.reference} · <Pill state={a.status} /></>} />
      <div className="page grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="grid content-start gap-6">
          {said && <Notice>{said}</Notice>}
          {problem && <Notice tone="error">{problem}</Notice>}
          {data.possibleDuplicates.length > 0 && (
            <section className="card grid gap-2">
              <h2 className="text-lg">Possibly the same person</h2>
              {data.possibleDuplicates.map((d) => (
                <div key={d.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span><Link href={`/manage/applications/${d.id}`} className="link">{d.reference}</Link> · {d.name} · {d.cohort} · {label(d.status)}</span>
                  {a.status !== "duplicate" && a.next.includes("duplicate") && <button className="link" disabled={busy} onClick={() => { const note = prompt("How do you know they are the same person?"); if (note) run(`/manage/applications/${a.id}/duplicate-of`, "POST", { otherId: d.id, note }).then(done("Closed as a duplicate.")); }}>This one repeats it</button>}
                </div>
              ))}
            </section>
          )}

          <section className="panel grid gap-3">
            <h2 className="text-xl">Application</h2>
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              <div><dt className="text-xs font-semibold">Date of birth</dt><dd>{day(a.birthDate)}{a.child && " (under 18 at the start)"}</dd></div>
              <div><dt className="text-xs font-semibold">Contact</dt><dd>{a.email ?? "Through guardian"}{a.phone && ` · ${a.phone}`}</dd></div>
              {a.guardian && <div className="sm:col-span-2"><dt className="text-xs font-semibold">Parent or guardian</dt><dd>{a.guardian.name} ({a.guardian.relationship}) · {a.guardian.email}</dd></div>}
            </dl>
            {a.cohort.questions.map((q) => <div key={q.key}><p className="text-sm font-semibold text-plum">{q.label}</p><p className="whitespace-pre-line">{a.answers?.[q.key] || "—"}</p></div>)}
          </section>

          {a.next.filter((s) => ACTIONS[s]).length > 0 && (
            <section className="panel grid gap-3">
              <h2 className="text-xl">Decide</h2>
              <div className="flex flex-wrap gap-2">{a.next.filter((s) => ACTIONS[s]).map((s) => <button key={s} className={to === s ? "btn" : "btn-quiet"} onClick={() => setTo(s)}>{ACTIONS[s].text}</button>)}</div>
              {to && (
                <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); run(`/manage/applications/${a.id}/decide`, "POST", { to, note: new FormData(e.currentTarget).get("note") ?? "" }).then(done(`Done: ${ACTIONS[to].text.toLowerCase()}. The applicant has been emailed.`)); }}>
                  <label className="text-sm font-semibold text-plum">{ACTIONS[to].reason ? "Reason (the applicant sees this)" : "Message to the applicant (optional)"}<textarea name="note" className="field min-h-20" required={ACTIONS[to].reason} minLength={ACTIONS[to].reason ? 5 : undefined} /></label>
                  <button className="btn justify-self-start" disabled={busy}>Confirm: {ACTIONS[to].text.toLowerCase()}</button>
                </form>
              )}
            </section>
          )}

          {a.waiver && !a.waiver.decidedAt && (
            <form className="panel grid gap-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(`/manage/applications/${a.id}/waiver`, "POST", { approve: f.get("approve") === "yes", note: f.get("note") }).then(done("Waiver decided. The applicant has been emailed.")); }}>
              <h2 className="text-xl">Fee waiver request</h2>
              <p className="whitespace-pre-line">&ldquo;{a.waiver.reason}&rdquo;</p>
              <label className="text-sm font-semibold text-plum">Decision<select name="approve" className="field"><option value="yes">Approve: no fee to pay</option><option value="no">Refuse: the fee still applies</option></select></label>
              <Field label="Reason for the decision (recorded)" name="note" minLength={5} required />
              <button className="btn justify-self-start" disabled={busy}>Decide waiver</button>
            </form>
          )}

          {a.child && data.applicantSees.guardianConsent === "waiting" && <RecordConsent id={a.id} run={run} busy={busy} done={done} />}
          {a.status === "accepted" && <button className="btn-quiet justify-self-start" disabled={busy} onClick={() => run(`/manage/applications/${a.id}/resend-activation`, "POST", {}).then(done("Account set-up link sent again."))}>Send the account set-up link again</button>}
        </div>

        <div className="grid content-start gap-6">
          <section className="panel grid gap-2">
            <h2 className="text-xl">Place</h2>
            {a.offer ? <p>Fee {a.offer.amount ? money(a.offer.amount, a.offer.currency) : "none"}{a.offer.dueAt && `, due ${day(a.offer.dueAt)}`}</p> : <p>No offer yet.</p>}
            {a.waiver?.decidedAt && <p>Waiver {a.waiver.approved ? "approved" : "refused"}: {a.waiver.note}</p>}
            {a.child && <p>Guardian consent: <Pill state={data.applicantSees.guardianConsent === "given" ? "accepted" : "pending"}>{data.applicantSees.guardianConsent.replace("_", " ")}</Pill></p>}
            {data.payments.map((p) => <p key={p.reference} className="text-sm">{p.reference}: {money(p.amount, p.currency)} <Pill state={p.status} /> {p.paidAt && day(p.paidAt)}</p>)}
            {data.consents.map((c) => <p key={c.id} className="text-sm">Consent ({c.scope}) from {c.giverName}, {c.relationship}, {c.method.replace("_", " ")}, {day(c.grantedAt)}{c.withdrawnAt && `, withdrawn ${day(c.withdrawnAt)}`}</p>)}
          </section>
          <section className="panel">
            <h2 className="text-xl">History</h2>
            <ol className="mt-3 grid gap-2 text-sm">{a.history.slice().reverse().map((h, i) => <li key={i}><b className="text-plum">{label(h.type)}</b> · {when(h.at)}{h.by && ` · ${h.by}`}{h.note && <span className="block">{h.note}</span>}</li>)}</ol>
          </section>
        </div>
      </div>
    </>
  );
}

function RecordConsent({ id, run, busy, done }: { id: string; run: ReturnType<typeof useAction>["run"]; busy: boolean; done: (t: string) => (ok: unknown) => void }) {
  return (
    <details className="panel">
      <summary className="cursor-pointer text-lg text-plum">Record consent given on paper or in person</summary>
      <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(`/manage/applications/${id}/consent`, "POST", { giverName: f.get("giverName"), relationship: f.get("relationship"), contact: f.get("contact"), note: f.get("note") }).then(done("Consent recorded.")); }}>
        <Field label="Who gave consent" name="giverName" required />
        <Field label="Relationship to the child" name="relationship" required />
        <Field label="Their phone or email" name="contact" required />
        <label className="text-sm font-semibold text-plum">How was it obtained, and where is the proof kept?<textarea name="note" className="field min-h-20" minLength={10} required /></label>
        <button className="btn justify-self-start" disabled={busy}>Record consent</button>
      </form>
    </details>
  );
}
