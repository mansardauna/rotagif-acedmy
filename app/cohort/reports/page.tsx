"use client";
import { go } from "@/lib/cohort/nav";
import { useState } from "react";
import { useApi } from "@/lib/cohort/api";
import { DEMO_DATA, demoDownload } from "@/lib/demo";
import { day, label } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading } from "@/components/cohort/ui";

type Row = {
  id: string; name: string; programme: string; startsOn: string; status: string; applicants: number; offered: number; confirmed: number;
  enrolled: number; sessionsHeld: number; attendanceRate: number | null; pendingAttendance: number; completed: number; certificates: number;
};
const COLS: [keyof Row, string][] = [["applicants", "Applicants"], ["offered", "Offered"], ["confirmed", "Confirmed"], ["enrolled", "Enrolled"], ["sessionsHeld", "Sessions held"], ["attendanceRate", "Attendance rate"], ["completed", "Completed"], ["certificates", "Certificates"]];

export default function Reports() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const { data, error } = useApi<{ cohorts: Row[]; definitions: Record<string, string>; programmes: string[] }>(`/reports${query ? `?${query}` : ""}`);
  const [reason, setReason] = useState("");
  if (!data) return <Loading error={error} />;
  const set = (k: string, v: string) => setFilters({ ...filters, [k]: v });
  return (
    <>
      <PageHead title="Programme reports" note="Figures per cohort. Exports carry no names." />
      <div className="page grid gap-6">
        <div className="panel flex flex-wrap items-end gap-4">
          <label className="text-sm font-semibold text-plum">Programme<select className="field" value={filters.programme ?? ""} onChange={(e) => set("programme", e.target.value)}><option value="">All</option>{data.programmes.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="text-sm font-semibold text-plum">Status<select className="field" value={filters.status ?? ""} onChange={(e) => set("status", e.target.value)}><option value="">All</option>{["draft", "open", "running", "closed"].map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></label>
          <label className="text-sm font-semibold text-plum">Starting from<input type="date" className="field" value={filters.from ?? ""} onChange={(e) => set("from", e.target.value)} /></label>
          <label className="text-sm font-semibold text-plum">to<input type="date" className="field" value={filters.to ?? ""} onChange={(e) => set("to", e.target.value)} /></label>
          <form className="ml-auto flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); const path = `/reports/export.csv?${new URLSearchParams({ ...filters, reason })}`; if (DEMO_DATA) demoDownload("cohort", path); else go(`/cohort-api${path}`); }}>
            <label className="text-sm font-semibold text-plum">Why are you exporting?<input className="field" value={reason} onChange={(e) => setReason(e.target.value)} minLength={5} required placeholder="Board report" /></label>
            <button className="btn-quiet">Download CSV</button>
          </form>
        </div>
        <div className="panel overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="bg-pale/50 text-plum"><tr><th className="p-3">Cohort</th>{COLS.map(([k, t]) => <th key={k} className="p-3" title={data.definitions[k]}>{t}</th>)}</tr></thead>
            <tbody>
              {data.cohorts.map((r) => (
                <tr key={r.id} className="border-t border-plum/10">
                  <td className="p-3"><b className="text-plum">{r.name}</b><span className="block text-xs">{r.programme} · {day(r.startsOn)} · {r.status}</span></td>
                  {COLS.map(([k]) => <td key={k} className="p-3">{k === "attendanceRate" ? (r.attendanceRate == null ? "—" : `${r.attendanceRate}%`) : String(r[k])}{k === "attendanceRate" && r.pendingAttendance > 0 && <span className="block text-xs">{r.pendingAttendance} unconfirmed</span>}</td>)}
                </tr>
              ))}
              {data.cohorts.length === 0 && <tr><td colSpan={COLS.length + 1} className="p-3">No cohorts match.</td></tr>}
            </tbody>
          </table>
        </div>
        <section className="panel">
          <h2 className="text-xl">What each figure means</h2>
          <dl className="mt-3 grid gap-3">{COLS.map(([k, t]) => data.definitions[k] && <div key={k}><dt className="font-semibold text-plum">{t}</dt><dd>{data.definitions[k]}</dd></div>)}</dl>
        </section>
      </div>
    </>
  );
}
