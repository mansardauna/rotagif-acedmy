"use client";
import Link from "@/components/cohort/Link";
import { useParams } from "next/navigation";
import { useRouter } from "@/lib/cohort/nav";
import { useState } from "react";
import { api, useApi } from "@/lib/cohort/api";
import { day, money } from "@/lib/cohort/format";
import { Field, Loading, Notice } from "@/components/cohort/ui";
import type { PublicCohort } from "@/app/cohort/page";

type Question = { key: string; label: string; required: boolean; long: boolean };

// Age at the cohort start, the same rule the server uses.
function ageAt(birth: string, on: string) {
  const b = new Date(birth), d = new Date(on);
  let a = d.getUTCFullYear() - b.getUTCFullYear();
  if (d.getUTCMonth() < b.getUTCMonth() || (d.getUTCMonth() === b.getUTCMonth() && d.getUTCDate() < b.getUTCDate())) a -= 1;
  return a;
}

export default function Apply() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data, error } = useApi<{ cohort: PublicCohort & { questions: Question[] } }>(`/cohorts/${slug}`);
  const [birth, setBirth] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data) return <Loading error={error} />;
  const c = data.cohort;
  const child = birth && ageAt(birth, c.startsOn) < 18;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const body = {
      firstName: get("firstName"), lastName: get("lastName"), birthDate: get("birthDate"),
      ...(get("email") && { email: get("email") }), ...(get("phone") && { phone: get("phone") }),
      answers: Object.fromEntries(c.questions.map((q) => [q.key, get(`q_${q.key}`)])),
      ...(child && { guardian: { name: get("gName"), relationship: get("gRel"), email: get("gEmail") } }),
      acceptPrivacy: f.get("acceptPrivacy") === "on",
    };
    setBusy(true); setProblem("");
    try {
      const r = await api<{ reference: string; token: string }>(`/cohorts/${slug}/apply`, "POST", body);
      router.push(`/application/${r.token}?new=1`);
    } catch (err) { setProblem((err as Error).message); setBusy(false); }
  }

  return (
    <div className="narrow grid gap-6">
      <div>
        <p className="kicker">{c.programme}</p>
        <h1 className="title">{c.name}</h1>
        <p className="mt-2">{c.summary}</p>
        <p className="mt-2 text-sm">{day(c.startsOn)} to {day(c.endsOn)}{c.applicationsCloseAt && ` · applications close ${day(c.applicationsCloseAt)}`}</p>
      </div>
      {c.fee && <Notice>There is an acceptance fee of {money(c.fee.amount, c.fee.currency)}. You pay nothing now: it is only asked for if you are offered a place. The payment provider adds its card processing fee at checkout, so you pay a little more than this.{c.fee.waiversOffered && " You can ask for a waiver if the fee is a barrier."}</Notice>}
      {!c.open ? <Notice>Applications for this cohort are closed.</Notice> : (
        <form onSubmit={submit} className="panel grid gap-5">
          <h2 className="text-xl">Apply</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="First name" name="firstName" autoComplete="given-name" required />
            <Field label="Last name" name="lastName" autoComplete="family-name" required />
          </div>
          <Field label="Date of birth" name="birthDate" type="date" required value={birth} onChange={(e) => setBirth(e.target.value)} />
          {!child && <Field label="Email" name="email" type="email" autoComplete="email" required={!child} />}
          <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" />
          {child && (
            <fieldset className="card grid gap-4">
              <legend className="font-semibold text-plum">Parent or guardian</legend>
              <p className="text-sm">You will be under 18 when the cohort starts, so we need a parent or guardian. We email them, not you, and they must agree before you can take part.</p>
              <Field label="Their full name" name="gName" required />
              <Field label="Relationship to you" name="gRel" placeholder="Mother, father, aunt…" required />
              <Field label="Their email" name="gEmail" type="email" required />
            </fieldset>
          )}
          {c.questions.map((q) => (
            <label key={q.key} className="text-sm font-semibold text-plum">
              {q.label}{!q.required && " (optional)"}
              {q.long ? <textarea name={`q_${q.key}`} className="field min-h-32" required={q.required} maxLength={4000} /> : <input name={`q_${q.key}`} className="field" required={q.required} maxLength={4000} />}
            </label>
          ))}
          <label className="flex gap-3 text-sm"><input type="checkbox" name="acceptPrivacy" required /> I have read <Link href="/privacy" className="link" target="_blank">how ROTAGI uses the information in this form</Link> (draft notice), which is used to decide on applications and run the cohort.</label>
          {problem && <Notice tone="error">{problem}</Notice>}
          <button className="btn justify-self-start" disabled={busy}>Send application</button>
        </form>
      )}
    </div>
  );
}
