"use client";
import { useState } from "react";
import { useAction, useApi } from "@/lib/cohort/api";
import { label, when } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice } from "@/components/cohort/ui";

type Ticket = { id: string; subject: string; from: string; status: string; messages: { text: string; staff: boolean; at: string }[]; updatedAt: string };

export default function HelpRequests() {
  const [status, setStatus] = useState("open");
  const { data, error, reload } = useApi<{ tickets: Ticket[] }>(`/help/staff/tickets?status=${status}`);
  const { run, problem, busy } = useAction();
  return (
    <>
      <PageHead title="Help requests" note="Questions from learners. Safety concerns go to the Child Protection Officer, not here.">
        <div className="flex gap-2" role="group" aria-label="Show">
          {["open", "answered", "closed"].map((s) => <button key={s} className={s === status ? "btn" : "btn-quiet"} aria-pressed={s === status} onClick={() => setStatus(s)}>{label(s)}</button>)}
        </div>
      </PageHead>
      <div className="page grid gap-4">
        {problem && <Notice tone="error">{problem}</Notice>}
        {!data ? <Loading error={error} /> : data.tickets.length === 0 ? <p>Nothing here.</p> : data.tickets.map((t) => (
          <article key={t.id} className="panel grid gap-3">
            <header><h2 className="text-lg">{t.subject}</h2><p className="text-sm">{t.from} · {when(t.updatedAt)}</p></header>
            <ul className="grid gap-2">{t.messages.map((m, i) => <li key={i} className={`rounded-lg p-3 ${m.staff ? "bg-pale/60" : "bg-plum/5"}`}><p className="text-xs font-semibold">{m.staff ? "Staff" : t.from} · {when(m.at)}</p><p className="whitespace-pre-line">{m.text}</p></li>)}</ul>
            {t.status !== "closed" && (
              <form className="grid gap-2" onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const f = new FormData(form);
                run(`/help/staff/tickets/${t.id}/reply`, "POST", { text: f.get("text"), close: f.get("close") === "on" }).then((ok) => { if (ok) { form.reset(); reload(); } });
              }}>
                <label className="text-sm font-semibold text-plum">Reply<textarea name="text" className="field min-h-20" required /></label>
                <label className="flex gap-2 text-sm"><input type="checkbox" name="close" /> This answers it: close the request</label>
                <button className="btn justify-self-start" disabled={busy}>Send reply</button>
              </form>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
