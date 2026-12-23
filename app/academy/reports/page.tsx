"use client";
import { useState } from "react";
import { useApi } from "@/lib/lms/api";
import { day } from "@/lib/lms/progress-view";
import { Field, Loading } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import ExportPanel, { type Filters } from "@/components/lms/ExportPanel";

const STAGES = ["registered", "enrolled", "started", "active", "completed", "certified"] as const;
const label = (s: string) => s[0].toUpperCase() + s.slice(1);
type Counts = Record<(typeof STAGES)[number], number | null>;
type Data = {
  uniqueLearners: Counts; enrolments: Counts; byCourse: (Counts & { name: string })[]; byAgeBand: (Counts & { name: string })[];
  courses: { id: string; title: string }[]; bands: string[]; definitions: [string, string][]; can: { exportEnrolments: boolean; seeLog: boolean };
};
type Entry = { id: string; by: string | null; at: string; kind: string; reason: string; rows: number; filters: { from?: string; to?: string; course?: string; band?: string } };

const NONE: Filters = { from: "", to: "", courseId: "", band: "" };

function Table({ title, note, first, rows }: { title: string; note: string; first: string; rows: (Counts & { name: string })[] }) {
  return (
    <section className="panel !p-0">
      <div className="p-5 pb-0"><h2 className="text-lg font-semibold">{title}</h2><p className="text-sm">{note}</p></div>
      <div className="overflow-x-auto">
        <table className="mt-3 w-full text-left">
          <thead className="border-b border-line text-xs uppercase tracking-wider">
            <tr><th className="px-5 py-3">{first}</th>{STAGES.map((s) => <th key={s} className="px-3 py-3 text-right">{label(s)}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-b border-line last:border-0">
                <th scope="row" className="px-5 py-3 font-semibold text-plum">{r.name}</th>
                {STAGES.map((s) => <td key={s} className="px-3 py-3 text-right tabular-nums">{r[s] ?? "–"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ExportLog() {
  const { data } = useApi<{ exports: Entry[] }>("/reports/exports");
  return (
    <section className="panel">
      <h2 className="text-lg font-semibold">Recent downloads</h2>
      {data && !data.exports.length && <p className="mt-2">Nothing has been downloaded.</p>}
      <ul className="mt-2 divide-y divide-line">
        {data?.exports.map((e) => (
          <li key={e.id} className="py-3 text-sm">
            <p className="font-semibold text-plum">{e.by ?? "unknown"} · {e.kind === "summary" ? "summary totals" : "line by line"} · {e.rows} rows · {day(e.at)}</p>
            <p className="break-words">{e.reason}</p>
            <p>{e.filters.from ?? "start"} to {e.filters.to ?? "today"}, {e.filters.course ?? "all courses"}, {e.filters.band ?? "all ages"}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Reports() {
  const [filters, setFilters] = useState<Filters>(NONE);
  const [downloads, setDownloads] = useState(0);
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const { data, error } = useApi<Data>(`/reports${query ? `?${query}` : ""}`);
  // The filter lists stay on screen while new figures load.
  const [lists, setLists] = useState<Pick<Data, "courses" | "bands"> | null>(null);
  if (data && !lists) setLists(data);

  function apply(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setFilters(Object.fromEntries(Object.keys(NONE).map((k) => [k, String(form.get(k) ?? "")])) as Filters);
  }

  return (
    <>
      <PageHead title="Programme reports" note="Counts only. No names appear here." />
      <div className="page grid gap-5">
        <form onSubmit={apply} onReset={() => setFilters(NONE)} className="panel grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
          <Field label="From" name="from" type="date" />
          <Field label="To" name="to" type="date" />
          <label className="block text-sm font-semibold text-plum">Course
            <select name="courseId" className="field"><option value="">All courses</option>{lists?.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          </label>
          <label className="block text-sm font-semibold text-plum">Age band
            <select name="band" className="field"><option value="">All ages</option>{lists?.bands.map((b) => <option key={b} value={b}>{b}</option>)}</select>
          </label>
          <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-4"><button className="btn">Show figures</button><button type="reset" className="btn-quiet">Clear</button></div>
        </form>

        {!data ? <Loading error={error} /> : (
          <>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {STAGES.map((s) => (
                <li key={s} className="panel !p-4">
                  <span className="text-sm font-semibold text-plum">{label(s)}</span>
                  <span className="block font-display text-3xl font-semibold text-plum">{data.uniqueLearners[s] ?? "–"}</span>
                  <span className="block text-xs">unique learners</span>
                  <span className="block text-xs">{data.enrolments[s] === null ? "\u00a0" : `${data.enrolments[s]} enrolments`}</span>
                </li>
              ))}
            </ul>
            <Table title="By course" note="Each learner counts once in each course they take." first="Course" rows={data.byCourse} />
            <Table title="By age band" note="Unique learners." first="Age" rows={data.byAgeBand} />
            <ExportPanel filters={filters} lines={data.can.exportEnrolments} onDone={() => setDownloads((n) => n + 1)} />
            {data.can.seeLog && <ExportLog key={downloads} />}
            <details className="panel">
              <summary className="cursor-pointer font-semibold text-plum">What these figures mean</summary>
              <dl className="mt-3 grid gap-3 text-sm">
                {data.definitions.map(([term, meaning]) => <div key={term}><dt className="font-semibold text-plum">{term}</dt><dd>{meaning}</dd></div>)}
              </dl>
            </details>
          </>
        )}
      </div>
    </>
  );
}
