"use client";
import Link from "@/components/lms/Link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApi } from "@/lib/lms/api";
import { Loading, Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";

type Entry = { id: string; at: string; action: string; actor: { id: string; name: string } | null; targetType: string | null; targetId: string | null; detail: string | null };
type Data = { total: number; page: number; pages: number; areas: string[]; entries: Entry[] };

const AREA_NAMES: Record<string, string> = {
  account: "Sign-in and accounts", user: "Account changes by administrators", consent: "Guardian consent", course: "Courses", module: "Modules", lesson: "Lessons",
  register: "Content register", enrolment: "Enrolments", quiz: "Quizzes", assignment: "Assignments handed in", submission: "Assignment reviews",
  learner: "Learner records viewed", certificate: "Certificates", report: "Report exports", concern: "Child protection (no details)", audit: "Audit log viewed",
};
const when = (value: string) => new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default function Audit() {
  return <Suspense fallback={<Loading error={null} />}><Log /></Suspense>;
}

function Log() {
  const params = useSearchParams();
  const [filters, setFilters] = useState({ area: "", from: "", to: "", actor: params.get("actor") ?? "", about: params.get("about") ?? "" });
  const [page, setPage] = useState(1);
  const { data, error } = useApi<Data>(`/admin/audit?${new URLSearchParams({ ...filters, page: String(page) })}`);
  const set = (change: Partial<typeof filters>) => { setFilters((f) => ({ ...f, ...change })); setPage(1); };

  return (
    <>
      <PageHead title="Audit log" note="Key actions across the LMS, newest first. Child protection entries show only that something happened. Opening this log is recorded too." />
      <div className="page grid gap-5">
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => e.preventDefault()}>
          <label className="text-sm font-semibold text-plum">Area
            <select className="field" value={filters.area} onChange={(e) => set({ area: e.target.value })}>
              <option value="">Everything</option>
              {(data?.areas ?? Object.keys(AREA_NAMES)).map((a) => <option key={a} value={a}>{AREA_NAMES[a] ?? a}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-plum">From<input type="date" className="field" value={filters.from} onChange={(e) => set({ from: e.target.value })} /></label>
          <label className="text-sm font-semibold text-plum">To<input type="date" className="field" value={filters.to} onChange={(e) => set({ to: e.target.value })} /></label>
          {(filters.actor || filters.about) && <button type="button" className="btn-quiet" onClick={() => set({ actor: "", about: "" })}>Show everyone</button>}
        </form>
        {(filters.actor || filters.about) && <Notice>Showing only actions {filters.actor ? "done by one person" : "about one record"}.</Notice>}
        {!data ? <Loading error={error} /> : !data.entries.length ? <p className="panel">Nothing recorded that matches.</p> : (
          <>
            <div className="panel overflow-x-auto !p-0">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line text-xs uppercase tracking-wider">
                  <tr><th className="p-3">When</th><th className="p-3">Action</th><th className="p-3">By</th><th className="p-3 max-md:hidden">About</th><th className="p-3 max-lg:hidden">Detail</th></tr>
                </thead>
                <tbody>
                  {data.entries.map((e) => (
                    <tr key={e.id} className="border-b border-line align-top last:border-0">
                      <td className="whitespace-nowrap p-3">{when(e.at)}</td>
                      <td className="p-3 font-semibold text-plum">{e.action}</td>
                      <td className="p-3">{e.actor ? <button className="link text-left" onClick={() => set({ actor: e.actor!.id, about: "" })}>{e.actor.name}</button> : "Nobody signed in"}</td>
                      <td className="p-3 max-md:hidden">
                        {!e.targetId ? (e.targetType ?? "—")
                          : e.targetType === "User" ? <Link className="link" href={`/admin/users/${e.targetId}`}>Account</Link>
                          : <button className="link text-left" onClick={() => set({ about: e.targetId!, actor: "" })}>{e.targetType}</button>}
                      </td>
                      <td className="max-w-md break-all p-3 font-mono text-xs max-lg:hidden">{e.detail ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span role="status">{data.total} entr{data.total === 1 ? "y" : "ies"} · page {data.page} of {data.pages}</span>
              {data.pages > 1 && <>
                <button className="btn-quiet" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>Newer</button>
                <button className="btn-quiet" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>Older</button>
              </>}
            </div>
          </>
        )}
      </div>
    </>
  );
}
