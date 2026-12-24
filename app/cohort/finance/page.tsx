"use client";
import { go } from "@/lib/cohort/nav";
import { useState } from "react";
import { useAction, useApi } from "@/lib/cohort/api";
import { DEMO_DATA, demoDownload } from "@/lib/demo";
import { day, label, money, when } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice, Pill } from "@/components/cohort/ui";

type Row = {
  reference: string; provider: string; application: string; applicant: string; applicationStatus: string; cohort: string;
  offered: number | null; amount: number; currency: string; fees: number | null; net: number | null; status: string;
  paidAt: string | null; createdAt: string; needsRefund: boolean; events: { source: string; status: string; note?: string; at: string }[];
};

// What staff may record by hand. "Paid" only ever comes from the payment provider.
const MOVES: Record<string, string[]> = { pending: ["cancelled", "expired"], paid: ["refunded", "disputed"], disputed: ["paid", "refunded"] };
const STATES = ["pending", "paid", "failed", "cancelled", "expired", "refunded", "disputed"];

export default function Finance() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const { data, error, reload } = useApi<{ cohorts: { id: string; name: string }[]; rows: Row[] }>(`/finance/payments${query ? `?${query}` : ""}`);
  const { run, problem, busy } = useAction();
  const [marking, setMarking] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  if (!data) return <Loading error={error} />;

  const set = (k: string, v: string) => setFilters({ ...filters, [k]: v });
  const totals = data.rows.filter((r) => r.status === "paid").reduce((t, r) => ({ amount: t.amount + r.amount, fees: t.fees + (r.fees ?? 0) }), { amount: 0, fees: 0 });
  const currency = data.rows[0]?.currency ?? "NGN";

  return (
    <>
      <PageHead title="Payments" note="Acceptance fees. A payment is only marked paid when the payment provider confirms it." />
      <div className="page grid gap-6">
        <form className="panel flex flex-wrap items-end gap-4" onSubmit={(e) => e.preventDefault()}>
          <label className="text-sm font-semibold text-plum">Cohort<select className="field" value={filters.cohortId ?? ""} onChange={(e) => set("cohortId", e.target.value)}><option value="">All</option>{data.cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="text-sm font-semibold text-plum">Status<select className="field" value={filters.status ?? ""} onChange={(e) => set("status", e.target.value)}><option value="">All</option>{STATES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></label>
          <label className="text-sm font-semibold text-plum">From<input type="date" className="field" value={filters.from ?? ""} onChange={(e) => set("from", e.target.value)} /></label>
          <label className="text-sm font-semibold text-plum">To<input type="date" className="field" value={filters.to ?? ""} onChange={(e) => set("to", e.target.value)} /></label>
        </form>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <p>Paid in this view: <b>{money(totals.amount, currency)}</b>, provider fees {money(totals.fees, currency)}, net <b>{money(totals.amount - totals.fees, currency)}</b>.</p>
          <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); const path = `/finance/payments.csv?${new URLSearchParams({ ...filters, reason })}`; if (DEMO_DATA) demoDownload("cohort", path); else go(`/cohort-api${path}`); }}>
            <label className="text-sm font-semibold text-plum">Why are you exporting?<input className="field" value={reason} onChange={(e) => setReason(e.target.value)} minLength={5} required placeholder="Monthly reconciliation" /></label>
            <button className="btn-quiet">Download CSV</button>
          </form>
        </div>
        {problem && <Notice tone="error">{problem}</Notice>}

        <div className="panel overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="bg-pale/50 text-plum"><tr><th className="p-3">Reference</th><th className="p-3">Applicant</th><th className="p-3">Cohort</th><th className="p-3">Amount</th><th className="p-3">Fees / net</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.reference} className="border-t border-plum/10 align-top">
                  <td className="p-3"><b className="text-plum">{r.reference}</b><span className="block text-xs">{when(r.createdAt)} · {r.provider}</span></td>
                  <td className="p-3">{r.applicant}<span className="block text-xs">{r.application} · {label(r.applicationStatus ?? "")}</span></td>
                  <td className="p-3">{r.cohort}</td>
                  <td className="p-3">{money(r.amount, r.currency)}{r.offered != null && r.offered !== r.amount && <span className="block text-xs text-red-800">Offer was {money(r.offered, r.currency)}</span>}</td>
                  <td className="p-3">{r.fees != null ? <>{money(r.fees, r.currency)}<span className="block text-xs">net {money(r.net!, r.currency)}</span></> : "—"}</td>
                  <td className="p-3"><Pill state={r.status} />{r.paidAt && <span className="block text-xs">{day(r.paidAt)}</span>}{r.needsRefund && <span className="mt-1 block font-semibold text-red-800">Refund needed</span>}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      {r.status === "pending" && <button className="link" disabled={busy} onClick={() => run(`/finance/payments/${r.reference}/check`, "POST", {}).then(reload)}>Ask provider</button>}
                      {MOVES[r.status] && marking !== r.reference && <button className="link" onClick={() => setMarking(r.reference)}>Record…</button>}
                    </div>
                    {marking === r.reference && (
                      <form className="mt-2 grid gap-2" onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        run(`/finance/payments/${r.reference}/mark`, "POST", { status: f.get("status"), note: f.get("note") }).then((ok) => { if (ok) { setMarking(null); reload(); } });
                      }}>
                        <select name="status" className="field mt-0">{MOVES[r.status].map((m) => <option key={m} value={m}>Mark {m}</option>)}</select>
                        <input name="note" className="field mt-0" placeholder="Reason and provider reference" minLength={5} required />
                        <div className="flex gap-2"><button className="btn" disabled={busy}>Save</button><button type="button" className="btn-quiet" onClick={() => setMarking(null)}>Cancel</button></div>
                      </form>
                    )}
                    <details className="mt-2"><summary className="cursor-pointer text-xs">History</summary><ul className="mt-1 grid gap-1 text-xs">{r.events.map((e, i) => <li key={i}>{when(e.at)} · {e.source}: {e.status}{e.note && ` (${e.note})`}</li>)}</ul></details>
                  </td>
                </tr>
              ))}
              {data.rows.length === 0 && <tr><td colSpan={7} className="p-3">No payments match.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
