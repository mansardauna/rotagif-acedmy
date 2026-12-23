"use client";
import { useAction } from "@/lib/lms/studio";
import { day } from "@/lib/lms/progress-view";
import type { Status } from "@/lib/lms/accounts";
import { Field, Notice } from "./ui";

export type Consent = { id: string; giverName: string; relationship: string; giverContact: string; method: string; policyVersion: string; grantedAt: string; withdrawnAt: string | null; recordedBy: string | null; note: string | null };

export default function ConsentPanel({ userId, status, consents, onSaved }: { userId: string; status: Status; consents: Consent[]; onSaved: (note: string) => void }) {
  const { run, problem, busy } = useAction();
  const live = consents.some((c) => !c.withdrawnAt);

  async function record(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = { giverName: form.get("giverName"), relationship: form.get("relationship"), giverContact: form.get("giverContact"), note: form.get("note"), confirmed: form.get("confirmed") === "on" };
    if (await run(`/admin/users/${userId}/consent`, "POST", body)) onSaved("Consent recorded. The account is now open.");
  }
  async function resend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("guardianEmail") ?? "").trim();
    const body = { reason: form.get("reason"), ...(email && { guardian: { name: form.get("guardianName"), relationship: form.get("relationship"), email } }) };
    const done = await run<{ sentTo: string }>(`/admin/users/${userId}/consent/resend`, "POST", body);
    if (done) onSaved(`A new consent link was emailed to ${done.sentTo}. The old link no longer works.`);
  }
  async function withdraw(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (await run(`/admin/users/${userId}/consent/withdraw`, "POST", { reason: new FormData(e.currentTarget).get("reason") })) onSaved("Consent withdrawn. The child has been signed out.");
  }

  return (
    <section className="panel grid gap-4">
      <h2 className="text-lg font-semibold">Guardian consent</h2>
      {problem && <Notice tone="error">{problem}</Notice>}
      {!consents.length && <p>No consent is recorded.</p>}
      {consents.map((c) => (
        <div key={c.id} className="card grid gap-1 text-sm">
          <p className="font-semibold text-plum">{c.giverName} ({c.relationship}) · {c.withdrawnAt ? `withdrawn ${day(c.withdrawnAt)}` : "in force"}</p>
          <p className="break-words">{c.giverContact}</p>
          <p className="break-words">{c.method === "staff_recorded" ? `Recorded by ${c.recordedBy ?? "staff"}` : "Given through the emailed link"} on {day(c.grantedAt)}, wording version {c.policyVersion}.</p>
          {c.note && <p className="break-words">{c.note}</p>}
        </div>
      ))}
      {status === "pending_guardian" && (
        <form onSubmit={record} className="grid gap-3">
          <p>Use this only when you have the consent in person or on paper.</p>
          <Field label="Guardian's full name" name="giverName" minLength={2} maxLength={100} required />
          <Field label="Relationship to the child" name="relationship" minLength={2} maxLength={40} required />
          <Field label="Guardian's phone or email" name="giverContact" minLength={5} maxLength={150} required />
          <Field label="How consent was obtained, and where the proof is kept" name="note" minLength={10} maxLength={500} required />
          <label className="flex items-start gap-3"><input type="checkbox" name="confirmed" className="mt-1 size-6 shrink-0 accent-[#d62d88]" required /><span>I have this guardian&apos;s consent and have checked who they are.</span></label>
          <button className="btn justify-self-start" disabled={busy}>Record consent</button>
        </form>
      )}
      {(status === "pending_guardian" || status === "declined") && (
        <form onSubmit={resend} className="grid gap-3 border-t border-line pt-4">
          <h3 className="font-semibold text-plum">Send the consent link again</h3>
          <p>{status === "declined" ? "The guardian declined, so the username was let go and the family may register again. Use this only if the guardian now wants to say yes: it reopens this account if the username is still free." : "Use this when the link expired or never arrived. The old link stops working. At most 5 go out a day."}</p>
          <Field label="Reason (kept on the record)" name="reason" minLength={3} maxLength={500} required />
          <fieldset className="grid gap-3">
            <legend className="text-sm">Send it to someone else instead (leave empty to use the guardian given at registration)</legend>
            <Field label="Guardian's full name" name="guardianName" maxLength={100} />
            <Field label="Relationship to the child" name="relationship" maxLength={40} />
            <Field label="Guardian's email" name="guardianEmail" type="email" />
          </fieldset>
          <button className="btn-quiet justify-self-start" disabled={busy}>Send a new link</button>
        </form>
      )}
      {live && (
        <form onSubmit={withdraw} className="grid gap-3 border-t border-line pt-4">
          <Field label="Reason for withdrawing consent" name="reason" minLength={3} maxLength={500} required />
          <button className="btn-quiet justify-self-start" disabled={busy}>Withdraw consent and close access</button>
        </form>
      )}
    </section>
  );
}
