"use client";
import Link from "@/components/cohort/Link";
import { useState } from "react";
import { useApi } from "@/lib/cohort/api";
import { ChildPill, dateTime, type Priority, PriorityPill, type Status, StatusPill } from "@/lib/cohort/safeguarding";
import { Loading, Notice } from "@/components/cohort/ui";
import PageHead from "@/components/cohort/PageHead";

type Data = {
  counts: { open: number; closed: number };
  alertsSetUp: boolean;
  concerns: { id: string; receivedAt: string; status: Status; priority: Priority; reporter: string | null; child: boolean; assignedTo: string | null; escalated: boolean; excerpt: string }[];
};

export default function Concerns() {
  const [show, setShow] = useState<"open" | "closed">("open");
  const { data, error, reload } = useApi<Data>(`/concerns?show=${show}`);

  return (
    <>
      <PageHead title="Child protection concerns" note="Confidential. Every time these records are opened, it is logged.">
        <button className="btn-quiet" onClick={reload}>Refresh</button>
      </PageHead>
      <div className="page grid gap-5">
        {data && !data.alertsSetUp && <Notice tone="error">No alert email is set up, so nobody is told when a concern arrives. Check this screen every day.</Notice>}
        <div className="flex gap-2" role="group" aria-label="Show">
          {(["open", "closed"] as const).map((value) => (
            <button key={value} aria-pressed={show === value} onClick={() => setShow(value)} className="min-h-10 rounded-full border border-plum/15 bg-white px-4 text-sm font-semibold capitalize text-plum hover:border-brand aria-pressed:border-plum aria-pressed:bg-plum aria-pressed:text-white">
              {value}{data ? ` (${data.counts[value]})` : ""}
            </button>
          ))}
        </div>
        {!data ? <Loading error={error} /> : !data.concerns.length ? <p className="panel">No {show} concerns.</p> : (
          <ul className="grid gap-3">
            {data.concerns.map((c) => (
              <li key={c.id}>
                <Link href={`/child-protection/${c.id}`} className={`panel grid gap-2 hover:border-brand ${c.priority === "urgent" && c.status !== "closed" ? "!border-l-[6px] !border-l-red-700" : ""}`}>
                  <span className="flex flex-wrap items-center gap-2">
                    <StatusPill status={c.status} /><PriorityPill priority={c.priority} />{c.child && <ChildPill />}
                    <span className="ml-auto text-sm">Received {dateTime(c.receivedAt)}</span>
                  </span>
                  <span className="break-words font-semibold text-plum">{c.excerpt}{c.excerpt.length === 120 ? "…" : ""}</span>
                  <span className="text-sm">{c.reporter ?? "Not signed in"} · {c.assignedTo ? `With ${c.assignedTo}` : "Nobody has taken it"} · {c.escalated ? "Escalation recorded" : "No escalation recorded"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
