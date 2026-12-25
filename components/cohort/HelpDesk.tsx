"use client";
import Link from "@/components/cohort/Link";
import { useState } from "react";
import { api, useApi } from "@/lib/cohort/api";
import { formData, label, when } from "@/lib/cohort/format";
import { Field, Loading, Notice, Pill } from "./ui";

type Ticket = { id: string; subject: string; status: string; messages: { text: string; staff: boolean; at: string }[]; updatedAt: string };

// The learner's own help requests. Safety worries go to the separate concern form.
export default function HelpDesk({ cohortId, compact = false }: { cohortId?: string; compact?: boolean }) {
  const { data, error, reload } = useApi<{ tickets: Ticket[] }>("/help/tickets");
  const [problem, setProblem] = useState("");
  const [sent, setSent] = useState(false);
  if (!data) return <Loading error={error} />;

  async function ask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await api("/help/tickets", "POST", { ...formData(e), ...(cohortId && { cohortId }) });
      form.reset(); setSent(true); setProblem(""); reload();
    } catch (err) { setProblem((err as Error).message); }
  }
  async function reply(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const form = e.currentTarget;
    try { await api(`/help/tickets/${id}/reply`, "POST", formData(e)); form.reset(); reload(); } catch (err) { setProblem((err as Error).message); }
  }

  return (
    <div className={compact ? "grid gap-6" : "page grid gap-6 lg:grid-cols-[2fr_3fr]"}>
      <div className="grid content-start gap-6">
        {!compact && <Notice><b>Worried about your safety or someone else&apos;s?</b> Do not use this form. <Link href="/concern" className="link">Report a concern</Link> goes straight to our Child Protection Officer.</Notice>}
        <form onSubmit={ask} className="panel grid gap-4">
          {!compact && <h2 className="text-xl">Support request</h2>}
          {sent && <Notice>Sent. We reply here, and by email if you have one.</Notice>}
          <Field label="What is it about?" name="subject" minLength={3} required />
          <label className="text-sm font-semibold text-plum">Tell us more<textarea name="text" className="field min-h-28" minLength={5} required /></label>
          {problem && <Notice tone="error">{problem}</Notice>}
          <button className="btn justify-self-start">Send request</button>
        </form>
      </div>
      <section className="grid content-start gap-4">
        {(!compact || data.tickets.length > 0) && <h2 className="text-xl">Your support requests</h2>}
        {!compact && data.tickets.length === 0 && <p>None yet.</p>}
        {data.tickets.map((t) => (
          <details key={t.id} className="panel" open={t.status === "answered"}>
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2"><b className="text-plum">{t.subject}</b><Pill state={t.status === "answered" ? "accepted" : "pending"}>{label(t.status)}</Pill></summary>
            <ul className="mt-3 grid gap-3">
              {t.messages.map((m, i) => <li key={i} className={`rounded-lg p-3 ${m.staff ? "bg-pale/60" : "bg-plum/5"}`}><p className="text-xs font-semibold">{m.staff ? "ROTAGI team" : "You"} · {when(m.at)}</p><p className="mt-1 whitespace-pre-line">{m.text}</p></li>)}
            </ul>
            {t.status !== "closed" && (
              <form onSubmit={(e) => reply(e, t.id)} className="mt-3 flex gap-2">
                <input name="text" className="field mt-0" placeholder="Reply" aria-label="Reply" required />
                <button className="btn-quiet">Send</button>
              </form>
            )}
          </details>
        ))}
      </section>
    </div>
  );
}
