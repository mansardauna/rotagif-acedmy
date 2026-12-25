"use client";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Link from "@/components/cohort/Link";
import { api, useApi } from "@/lib/cohort/api";
import HelpDesk from "@/components/cohort/HelpDesk";
import Icon from "@/components/cohort/Icon";
import { Loading } from "@/components/cohort/ui";

const ORDER = ["Getting started", "Sessions and attendance", "Tasks and your project", "Fees and payments", "Certificates", "Getting help"];
type Article = { id: string; section: string; question: string; answer: string };
type Ready = { ready: { key: string; label: string; done: boolean; href?: string }[]; cohort: { name: string } };

// Help (PRD CM-02): how to get set up, searchable answers written by the programme team,
// and the learner's own questions to the team. Safety worries go to the separate concern form.
export default function Help() {
  const { cohortId } = useParams<{ cohortId: string }>();
  // Seeing this page is the "know where to get help" step of getting ready.
  useEffect(() => { api(`/learn/${cohortId}/ready/help`, "POST", {}).catch(() => {}); }, [cohortId]);
  const faqs = useApi<{ articles: Article[] }>(`/learn/${cohortId}/help-articles`);
  const overview = useApi<Ready>(`/learn/${cohortId}/overview`);
  const [q, setQ] = useState("");

  const sections = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const found = (faqs.data?.articles ?? []).filter((a) => words.every((w) => `${a.question} ${a.answer} ${a.section}`.toLowerCase().includes(w)));
    const by = new Map<string, Article[]>();
    for (const a of found) by.set(a.section, [...(by.get(a.section) ?? []), a]);
    // The usual order first (starting out, then the course, then help), then any section staff added.
    const rank = (sec: string) => { const n = ORDER.indexOf(sec); return n < 0 ? ORDER.length : n; };
    return [...by.entries()].sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]));
  }, [faqs.data, q]);

  return (
    <div className="page grid max-w-[46rem]! gap-6">
      <header>
        <p className="kicker">Support</p>
        <h1 className="title mt-2">Help and support</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/concern" className="btn">Report a concern</Link>
          <a href="#faqs" className="btn-quiet">FAQs</a>
        </div>
      </header>

      {overview.data && (
        <section className="panel">
          <h2 className="text-base font-semibold">Get ready</h2>
          <ol className="mt-3 grid gap-2.5">
            {overview.data.ready.map((r, n) => (
              <li key={r.key} className="flex items-start gap-3">
                <span className="check mt-0.5" data-done={r.done} aria-hidden="true">{r.done && <Icon name="check" size={12} />}</span>
                <span className={r.done ? "text-ink/60 line-through" : ""}>
                  <b className="font-semibold text-plum">{n + 1}.</b>{" "}
                  {r.done || !r.href ? r.label : <Link href={r.href} className="link">{r.label}</Link>}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm"><b className="font-semibold text-plum">Good to know.</b> Your facilitator confirms attendance after each session, so it can show as &quot;Waiting for confirmation&quot; for a day or two. If a session is missed, the recording appears on the Live sessions page when it is ready.</p>
        </section>
      )}

      <h2 id="faqs" className="scroll-mt-24 text-xl">FAQs</h2>
      <label className="relative block">
        <span className="sr-only">Search FAQs</span>
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/60"><Icon name="search" size={16} /></span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search FAQs" className="field mt-0! pl-9!" />
      </label>

      {!faqs.data ? <Loading error={faqs.error} /> : sections.length === 0 ? (
        <p className="text-sm">{q ? <>Nothing matches &quot;{q}&quot;. Ask the team below.</> : "The programme team has not added answers yet. Ask them below."}</p>
      ) : sections.map(([section, list]) => (
        <section key={section} className="grid gap-2">
          <h2 className="text-base font-semibold">{section}</h2>
          <div className="faq">
            {list.map((a) => (
              <details key={a.id} open={Boolean(q)}>
                <summary>{a.question}<Icon name="chevron" size={16} /></summary>
                <div>{a.answer}</div>
              </details>
            ))}
          </div>
        </section>
      ))}

      <section className="grid gap-3 border-t border-line pt-6">
        <h2 className="text-base font-semibold">Support request</h2>
        <HelpDesk cohortId={cohortId} compact />
      </section>
      <p className="text-sm">Still stuck, or worried about someone&apos;s safety? <Link href="/concern" className="link">Report a concern</Link> goes straight to our Child Protection Officer.</p>
    </div>
  );
}
