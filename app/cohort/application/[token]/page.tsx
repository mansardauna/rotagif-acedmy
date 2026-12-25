"use client";
import { to } from "@/lib/cohort/nav";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/cohort/api";
import { day, label, money } from "@/lib/cohort/format";
import { Loading, Notice } from "@/components/cohort/ui";

type View = {
  reference: string; firstName: string; status: string; statusLabel: string; message: string | null;
  cohort: { name: string; programme: string; startsOn: string; endsOn: string };
  guardianConsent: "given" | "waiting" | "not_needed";
  offer: { amount: number; currency: string; dueAt: string | null; terms: string; waiversOffered: boolean } | null;
  waiver: { requestedAt: string; decided: boolean; approved: boolean | null } | null;
  payment: { status: string; amount: number; currency: string; paidAt: string | null; reference: string } | null;
  canPay: boolean;
};

// The progress bar, in the programme's wording. Each step lists the statuses that have reached it.
const STEPS: { name: string; reached: string[] }[] = [
  { name: "Application received", reached: ["submitted", "shortlisted", "info_requested", "waitlisted", "offered", "accepted", "enrolled"] },
  { name: "Under review", reached: ["shortlisted", "info_requested", "waitlisted", "offered", "accepted", "enrolled"] },
  { name: "Offer received", reached: ["offered", "accepted", "enrolled"] },
  { name: "Enrolled", reached: ["enrolled"] },
];
// What the applicant sees for each status the server sends.
const NAMES: Record<string, string> = {
  submitted: "Application received",
  shortlisted: "Under review",
  info_requested: "Under review",
  waitlisted: "Under review",
  offered: "Offer received",
  accepted: "Offer accepted",
  enrolled: "Enrolled",
  declined: "Not selected",
};
const SAYS: Record<string, string> = {
  submitted: "We have your application. Staff read every one; we will email you when there is news.",
  shortlisted: "You are shortlisted. We will email you when there is news.",
  info_requested: "We need a little more information. Please reply to our email.",
  waitlisted: "You are on the waiting list. We will email you if a place opens.",
  offered: "You have been offered a place. Follow the steps below to accept it.",
  accepted: "Your place is confirmed. We have emailed a link to set up your account.",
  enrolled: "You are enrolled. Sign in to see your cohort.",
  declined: "We could not offer you a place this time. Thank you for applying.",
  withdrawn: "This application was withdrawn.",
  expired: "The offer lapsed because the deadline passed. Contact us if you still want to join.",
  duplicate: "This application was replaced by another one from you.",
};

export default function Application() {
  const { token } = useParams<{ token: string }>();
  const search = useSearchParams();
  const [view, setView] = useState<View | null>(null);
  const { data, error } = useApi<{ application: View }>(`/applications/${token}`);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(Boolean(search.get("payment")));
  const app = view ?? data?.application;

  // Back from checkout: ask the server, which asks the payment provider. The address bar proves nothing.
  useEffect(() => {
    const ref = search.get("payment") ?? search.get("reference");
    if (!ref) return;
    api<{ application: View }>(`/applications/${token}/payments/${encodeURIComponent(ref)}/verify`, "POST", {})
      .then((r) => setView(r.application))
      .catch((e) => setProblem(e.message))
      .finally(() => { setChecking(false); history.replaceState(null, "", location.pathname); });
  }, [search, token]);

  if (!app) return <Loading error={error} />;

  async function pay() {
    setBusy(true); setProblem("");
    try {
      const r = await api<{ checkoutUrl: string }>(`/applications/${token}/checkout`, "POST", {});
      sessionStorage.setItem("pay-return", location.pathname);
      location.assign(r.checkoutUrl);
    } catch (e) { setProblem((e as Error).message); setBusy(false); }
  }
  async function waiver(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setProblem("");
    try {
      const r = await api<{ application: View }>(`/applications/${token}/waiver`, "POST", { reason: new FormData(e.currentTarget).get("reason") });
      setView(r.application);
    } catch (err) { setProblem((err as Error).message); }
    setBusy(false);
  }

  return (
    <div className="narrow grid gap-6">
      <div>
        <p className="kicker">Application {app.reference}</p>
        <h1 className="title">{search.get("new") ? "Application received" : "Application status"}</h1>
        <p className="mt-1 text-sm">{app.cohort.name} · {day(app.cohort.startsOn)} to {day(app.cohort.endsOn)}</p>
      </div>
      {search.get("new") && <Notice>We emailed you this page&apos;s link: keep it private, it is how you track your application.</Notice>}

      <ol className="grid grid-cols-4 gap-2 text-center text-xs font-semibold" aria-label="Application progress">
        {STEPS.map((s, i) => {
          const on = s.reached.includes(app.status);
          const current = on && !STEPS[i + 1]?.reached.includes(app.status);
          return <li key={s.name} className={`rounded-lg p-2 ${on ? "bg-brand text-white" : "bg-pale/50 text-plum"}`} aria-current={current ? "step" : undefined}>{s.name}</li>;
        })}
      </ol>

      <section className="panel grid gap-3">
        <h2 className="text-xl">Status: {NAMES[app.status] ?? label(app.statusLabel)}</h2>
        <p>{SAYS[app.status] ?? ""}</p>
        {app.message && <p className="card whitespace-pre-line">{app.message}</p>}
      </section>

      {checking && <Notice>Checking your payment with the payment provider…</Notice>}
      {problem && <Notice tone="error">{problem}</Notice>}

      {app.guardianConsent === "waiting" && <Notice>We are waiting for your parent or guardian to agree. We emailed them a link.</Notice>}

      {app.offer && app.status === "offered" && (
        <section className="panel grid gap-4">
          <h2 className="text-xl">Your cohort offer</h2>
          <p>Review the schedule, conditions and any approved acceptance fee or waiver before confirming your place.</p>
          {app.offer.amount > 0 ? (
            <>
              <p>Acceptance fee: <b>{money(app.offer.amount, app.offer.currency)}</b>{app.offer.dueAt && <>, due by <b>{day(app.offer.dueAt)}</b></>}. If it is not paid by then, the offer lapses and the place goes to someone else.{" The payment provider adds its card processing fee on its own page, so the total you pay there is a little more than the fee."}</p>
              {app.offer.terms && <p className="text-sm">{app.offer.terms}</p>}
              {app.payment?.status === "pending" && <Notice>A payment was started and is not confirmed yet. If you paid, wait a minute and reload this page.</Notice>}
              {app.payment && ["failed", "cancelled"].includes(app.payment.status) && <Notice tone="error">Your last payment did not go through. You can try again.</Notice>}
              {app.canPay && <button className="btn justify-self-start" onClick={pay} disabled={busy}>Accept offer and pay {money(app.offer.amount, app.offer.currency)} securely</button>}
              {app.waiver ? (
                <Notice>{!app.waiver.decided ? "Your waiver request is with the programme team. You do not need to pay while it is considered." : app.waiver.approved ? "Your waiver was approved." : "Your waiver request was not approved. You can still pay the fee."}</Notice>
              ) : app.offer.waiversOffered && (
                <details className="card">
                  <summary className="cursor-pointer font-semibold text-plum">The fee is a barrier: ask for a waiver</summary>
                  <form onSubmit={waiver} className="mt-3 grid gap-3">
                    <label className="text-sm font-semibold text-plum">Tell us briefly why<textarea name="reason" className="field min-h-24" minLength={10} required /></label>
                    <button className="btn-quiet justify-self-start" disabled={busy}>Send waiver request</button>
                  </form>
                </details>
              )}
            </>
          ) : <p>There is no fee for this cohort.</p>}
        </section>
      )}

      {app.payment?.status === "paid" && <Notice>Payment received: {money(app.payment.amount, app.payment.currency)} on {day(app.payment.paidAt)}. Reference {app.payment.reference}.</Notice>}
      {app.status === "accepted" && (
        <section className="panel grid gap-3">
          <h2 className="text-xl">Complete enrolment</h2>
          <p>Guardian consent where applicable, payment or waiver where applicable, and account activation are verified before access. Use the link we emailed you to set up your account.</p>
        </section>
      )}
      {app.status === "enrolled" && <a href={to("/login")} className="btn justify-self-start">Sign in</a>}
    </div>
  );
}
