"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, useAction, useApi } from "@/lib/cohort/api";
import { when } from "@/lib/cohort/format";
import { toLocal, useCan } from "@/lib/cohort/staff";
import PageHead from "@/components/cohort/PageHead";
import { SessionForm, assigned } from "@/components/cohort/CohortTabs";
import { Loading, Notice, Pill } from "@/components/cohort/ui";

type Register = {
  session: { id: string; title: string; startsAt: string; endsAt: string; status: string; cohort: { id: string; name: string } };
  learners: { id: string; name: string; status: string; checkedInAt: string | null; verified: boolean; appeal: unknown }[];
};
type Full = { id: string; title: string; description: string; startsAt: string; endsAt: string; joinUrl: string; recordingUrl: string; location?: string; attendanceRequired: boolean; facilitatorIds: string[]; materials: { label: string; url: string }[] };
const STATES = ["present", "late", "absent", "excused"];

export default function SessionPage() {
  const { sid } = useParams<{ sid: string }>();
  const { data, error, reload } = useApi<Register>(`/teach/sessions/${sid}/register`);
  const [full, setFull] = useState<Full | null>(null);
  const [marks, setMarks] = useState<Record<string, { status: string; reason?: string }>>({});
  const [editing, setEditing] = useState(false);
  const [said, setSaid] = useState("");
  const { run, problem, busy } = useAction();
  const can = useCan();
  const cohort = useApi<{ cohort: { facilitatorIds: string[] }; facilitators: { id: string; name: string }[] }>(data ? `/manage/cohorts/${data.session.cohort.id}` : null);

  useEffect(() => {
    if (!data) return;
    api<{ sessions: Full[] }>(`/teach/cohorts/${data.session.cohort.id}/sessions`).then((r) => setFull(r.sessions.find((s) => s.id === sid) ?? null)).catch(() => {});
  }, [data, sid]);
  if (!data) return <Loading error={error} />;
  const s = data.session;
  const started = new Date(s.startsAt).getTime() <= Date.now();
  const changed = Object.keys(marks).length;

  function save() {
    const list = Object.entries(marks).map(([userId, m]) => ({ userId, status: m.status, ...(m.reason && { reason: m.reason }) }));
    run<{ changed: number }>(`/teach/sessions/${sid}/register`, "PUT", { marks: list }).then((r) => { if (r) { setMarks({}); setSaid("Register saved."); reload(); } });
  }

  return (
    <>
      <PageHead title={s.title} crumbs={[{ href: "/manage", label: "Cohorts" }, { href: `/manage/${s.cohort.id}?tab=sessions`, label: s.cohort.name }]} note={<>{when(s.startsAt)} {s.status === "cancelled" && <Pill state="cancelled" />}</>}>
        {can.manage && s.status !== "cancelled" && <button className="btn-quiet" onClick={() => setEditing(!editing)}>{editing ? "Close" : "Edit session"}</button>}
        {can.manage && s.status !== "cancelled" && !started && <button className="btn-quiet" disabled={busy} onClick={() => { const note = prompt("Why is it cancelled, and what happens instead? Learners are emailed this."); if (note) run(`/teach/sessions/${sid}/cancel`, "POST", { note }).then((ok) => ok && reload()); }}>Cancel session</button>}
      </PageHead>
      <div className="page grid gap-6">
        {said && <Notice>{said}</Notice>}
        {problem && <Notice tone="error">{problem}</Notice>}
        {can.manage && editing && full && (
          <SessionForm editing busy={busy} facilitators={assigned(cohort.data ?? undefined)} initial={{ ...full, startsLocal: toLocal(full.startsAt), endsLocal: toLocal(full.endsAt) }}
            onSubmit={(b) => run(`/teach/sessions/${sid}`, "PUT", b).then((ok) => { if (ok) { setEditing(false); setSaid("Session saved."); reload(); } })} />
        )}
        <section className="grid gap-3">
          <h2 className="text-xl">Register</h2>
          {!started ? <Notice>Attendance can be recorded once the session has started. Learners can check in from 15 minutes before.</Notice> : s.status === "cancelled" ? null : (
            <>
              <p className="text-sm">A learner&apos;s own check-in only shows they said they were there. Your mark is what counts. Changing a confirmed mark needs a reason.</p>
              <div className="panel overflow-x-auto p-0 sm:p-0">
                <table className="w-full min-w-[40rem] text-left text-sm">
                  <thead className="bg-pale/50 text-plum"><tr><th className="p-3">Learner</th><th className="p-3">Checked in</th><th className="p-3">Mark</th></tr></thead>
                  <tbody>
                    {data.learners.map((l) => {
                      const m = marks[l.id];
                      const value = m?.status ?? (l.status === "pending" ? "" : l.status);
                      return (
                        <tr key={l.id} className="border-t border-plum/10 align-top">
                          <td className="p-3 font-semibold text-plum">{l.name}{l.verified && <span className="block text-xs font-normal">confirmed</span>}</td>
                          <td className="p-3">{l.checkedInAt ? when(l.checkedInAt) : "—"}</td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={`Mark ${l.name}`}>
                              {STATES.map((st) => <button key={st} type="button" role="radio" aria-checked={value === st} className={value === st ? "btn min-h-9 px-3 py-1 text-sm" : "btn-quiet min-h-9 px-3 text-sm"} onClick={() => setMarks({ ...marks, [l.id]: { ...m, status: st } })}>{st}</button>)}
                            </div>
                            {m && l.verified && m.status !== l.status && <input className="field mt-2" placeholder="Reason for the change" value={m.reason ?? ""} onChange={(e) => setMarks({ ...marks, [l.id]: { ...m, reason: e.target.value } })} />}
                          </td>
                        </tr>
                      );
                    })}
                    {data.learners.length === 0 && <tr><td className="p-3">No one is enrolled.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap gap-3">
                <button className="btn" disabled={busy || !changed} onClick={save}>Save {changed || ""} mark{changed === 1 ? "" : "s"}</button>
                <button className="btn-quiet" disabled={busy} onClick={() => setMarks(Object.fromEntries(data.learners.filter((l) => l.status === "pending").map((l) => [l.id, { status: l.checkedInAt ? "present" : "absent" }])))}>Fill the rest: checked in → present, others → absent</button>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
