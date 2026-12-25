"use client";
import { useState } from "react";
import { api } from "@/lib/cohort/api";
import { useCohortApi, type Figures } from "@/lib/cohort/learn";
import { day, label } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice, Pill, Stat } from "@/components/cohort/ui";

type Row = {
  id: string; title: string; startsAt: string; status: string; canAppeal: boolean;
  appeal: { reason: string; at: string; outcome: string | null; note: string | null } | null;
  changes: { from: string; to: string; reason: string; at: string }[];
};

export default function Attendance() {
  const { cohortId, data, error, reload } = useCohortApi<{ figures: Figures; sessions: Row[] }>("/attendance");
  const [open, setOpen] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  if (!data) return <Loading error={error} />;
  const f = data.figures;

  async function appeal(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    try {
      await api(`/learn/${cohortId}/attendance/${id}/appeal`, "POST", { reason: new FormData(e.currentTarget).get("reason") });
      setOpen(null); setProblem(""); reload();
    } catch (err) { setProblem((err as Error).message); }
  }

  return (
    <>
      <PageHead title="Attendance" note="If you think a session was recorded wrongly, or you missed it for a good reason, send an attendance appeal from the table below." />
      <div className="page grid gap-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat label="Attendance rate" value={f.rate == null ? "—" : `${f.rate}%`} note={`${f.attended} of ${f.denominator} counted sessions`} />
          <Stat label="Present / late" value={`${f.present} / ${f.late}`} />
          <Stat label="Absent" value={f.absent} note={f.excused ? `${f.excused} excused (not counted)` : undefined} />
          <Stat label="Waiting" value={f.pending} note="Not yet confirmed by a facilitator" />
        </div>
        <p className="text-sm"><b>How the rate is worked out:</b> {f.formula}</p>
        {problem && <Notice tone="error">{problem}</Notice>}
        <div className="panel overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[36rem] text-left">
            <thead className="bg-pale/50 text-sm text-plum"><tr><th className="p-3">Session</th><th className="p-3">Date</th><th className="p-3">Status</th><th className="p-3">Attendance appeal</th></tr></thead>
            <tbody>
              {data.sessions.map((s) => (
                <tr key={s.id} className="border-t border-plum/10 align-top">
                  <td className="p-3 font-semibold text-plum">{s.title}</td>
                  <td className="p-3 text-sm">{day(s.startsAt)}</td>
                  <td className="p-3">
                    <Pill state={s.status} />
                    {s.changes.map((c, i) => <p key={i} className="mt-1 text-xs">Changed from {c.from} to {c.to}: {c.reason}</p>)}
                  </td>
                  <td className="p-3 text-sm">
                    {s.appeal ? (
                      <p>{s.appeal.outcome ? <>{label(s.appeal.outcome)}{s.appeal.note && `: ${s.appeal.note}`}</> : "Appeal sent, waiting for a decision"}</p>
                    ) : s.canAppeal && (open === s.id ? (
                      <form onSubmit={(e) => appeal(e, s.id)} className="grid gap-2">
                        <label className="font-semibold text-plum">What happened?<textarea name="reason" className="field min-h-20" minLength={10} required /></label>
                        <div className="flex gap-2"><button className="btn">Submit appeal</button><button type="button" className="btn-quiet" onClick={() => setOpen(null)}>Cancel</button></div>
                      </form>
                    ) : <button className="link" onClick={() => setOpen(s.id)}>Send an attendance appeal</button>)}
                  </td>
                </tr>
              ))}
              {data.sessions.length === 0 && <tr><td colSpan={4} className="p-3">No sessions have been held yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
