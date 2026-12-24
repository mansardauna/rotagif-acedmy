"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useApi } from "@/lib/cohort/api";
import { useAction } from "@/lib/cohort/api";
import { ChildPill, dateTime, type Priority, PriorityPill, type Status, StatusPill } from "@/lib/cohort/safeguarding";
import { Field, Loading, Notice } from "@/components/cohort/ui";
import PageHead from "@/components/cohort/PageHead";

type Entry = { type: "take" | "priority" | "note" | "escalate" | "close" | "reopen"; text: string | null; to: string | null; priority: string | null; by: string | null; at: string };
type Concern = {
  id: string; receivedAt: string; status: Status; priority: Priority; message: string; contact: string | null; assignedTo: string | null; mine: boolean;
  reporter: { name: string; signIn: string; age: number | null; child: boolean; guardian: { name: string; relationship: string; contact: string; withdrawn: boolean } | null } | null;
  history: Entry[];
};

const describe = (e: Entry) =>
  ({ take: "Took on this concern", priority: `Set priority to ${e.priority}`, note: "Added a note", escalate: `Escalated to ${e.to}`, close: "Closed the concern", reopen: "Reopened the concern" })[e.type];

const FORMS = {
  note: { tab: "Note", label: "What did you see, hear or do?", button: "Add note" },
  escalate: { tab: "Escalation", label: "How did you tell them, and what was agreed?", button: "Record escalation" },
  close: { tab: "Close", label: "Outcome", button: "Close concern" },
};

export default function ConcernDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<Concern>(`/concerns/${id}`);
  const [kind, setKind] = useState<keyof typeof FORMS>("note");
  const { run, problem, busy } = useAction();
  if (!data) return <Loading error={error} />;
  const closed = data.status === "closed";
  const form = closed ? { label: "Why is it being reopened?", button: "Reopen concern" } : FORMS[kind];

  const act = async (body: Record<string, unknown>) => {
    const ok = await run(`/concerns/${id}/actions`, "POST", { ...body, seen: data.history.length });
    if (ok) reload();
    return ok;
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = e.currentTarget;
    const type = closed ? "reopen" : kind;
    if (type === "close" && !confirm("Close this concern? The record is kept and can be reopened.")) return;
    if (await act({ type, ...Object.fromEntries(new FormData(target)) })) { target.reset(); setKind("note"); }
  }

  const r = data.reporter;
  return (
    <>
      <PageHead title="Concern" crumbs={[{ href: "/child-protection", label: "Child protection concerns" }]} note={<>Reference <span className="break-all">{data.id}</span> · received {dateTime(data.receivedAt)}</>}>
        <div className="flex flex-wrap gap-2"><StatusPill status={data.status} /><PriorityPill priority={data.priority} />{r?.child && <ChildPill />}</div>
      </PageHead>
      <div className="page grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-5">
          <section className="panel">
            <h2 className="kicker">What was reported</h2>
            <p className="mt-3 whitespace-pre-wrap break-words text-lg leading-8">{data.message}</p>
          </section>

          <section className="panel">
            <h2 className="text-lg font-semibold">What has been done</h2>
            {!data.history.length && <p className="mt-2">Nothing yet.</p>}
            <ol className="mt-2 divide-y divide-plum/10">
              {data.history.map((e, i) => (
                <li key={i} className="py-3">
                  <p className="font-semibold text-plum">{describe(e)}</p>
                  {e.text && <p className="mt-1 whitespace-pre-wrap break-words">{e.text}</p>}
                  <p className="mt-1 text-sm">{e.by ?? "Unknown"} · {dateTime(e.at)}</p>
                </li>
              ))}
            </ol>
          </section>

          <form key={closed ? "closed" : kind} onSubmit={submit} className="panel grid gap-4">
            {!closed && (
              <div className="flex flex-wrap gap-5 border-b border-plum/10" role="group" aria-label="Add to the record">
                {(Object.keys(FORMS) as (keyof typeof FORMS)[]).map((k) => (
                  <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className="border-b-[3px] border-transparent py-2 font-semibold text-plum aria-pressed:border-brand">{FORMS[k].tab}</button>
                ))}
              </div>
            )}
            {problem && <Notice tone="error">{problem} <button type="button" className="link" onClick={reload}>Reload</button></Notice>}
            {!closed && kind === "escalate" && <Field label="Who did you escalate to? (name and role)" name="to" maxLength={200} required />}
            <label className="block text-sm font-semibold text-plum">{form.label}<textarea name="text" className="field" rows={4} minLength={3} maxLength={4000} required /></label>
            <button className="btn justify-self-start" disabled={busy}>{form.button}</button>
            <p className="text-sm">Entries cannot be edited or removed.{!closed && kind === "escalate" && " This records an escalation you have made. It does not send anything."}</p>
          </form>
        </div>

        <div className="grid gap-5">
          <section className="panel grid gap-3">
            <h2 className="kicker">Handling</h2>
            <p>{data.assignedTo ? <>With <b>{data.assignedTo}</b></> : "Nobody has taken this on."}</p>
            {!closed && (
              <>
                <button className="btn" disabled={busy || data.mine} onClick={() => act({ type: "take" })}>{data.mine ? "You have this" : "Take this on"}</button>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Priority">
                  {(["urgent", "routine"] as const).map((p) => (
                    <button key={p} className="btn-quiet capitalize aria-pressed:border-plum aria-pressed:bg-plum aria-pressed:text-white" aria-pressed={data.priority === p} disabled={busy || data.priority === p} onClick={() => act({ type: "priority", priority: p })}>{p}</button>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="panel grid gap-2 break-words">
            <h2 className="kicker">Who reported it</h2>
            {r ? <p><b>{r.name}</b>{r.age !== null && `, aged ${r.age}`}<span className="block text-sm">Signs in as {r.signIn}</span></p> : <p>Someone who was not signed in.</p>}
            <p className="text-sm">{data.contact ? <>Asked to be reached at: <b>{data.contact}</b></> : "No contact details were given."}</p>
            {r?.child && (
              <div className="mt-2 border-t border-plum/10 pt-3">
                <h3 className="text-sm font-semibold">Guardian on record</h3>
                {r.guardian ? (
                  <p className="text-sm">{r.guardian.name} ({r.guardian.relationship})<span className="block">{r.guardian.contact}</span>{r.guardian.withdrawn && <span className="block font-semibold">Consent has been withdrawn.</span>}</p>
                ) : <p className="text-sm">None.</p>}
                <p className="mt-2 rounded-lg bg-amber-100 p-3 text-sm text-plum">Before contacting the guardian, consider whether they could be involved in the concern.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
