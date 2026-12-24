"use client";
import { useState } from "react";
import { useApi } from "@/lib/cohort/api";
import { when } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading } from "@/components/cohort/ui";

type Entry = { id: string; at: string; action: string; actor: string | null; targetType: string | null; targetId: string | null; detail: string | null };
const AREAS = ["application", "payment", "consent", "attendance", "project", "showcase", "certificate", "user", "account", "cohort", "report", "audit"];

export default function Audit() {
  const [area, setArea] = useState("");
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ page: String(page), ...(area && { area }) }).toString();
  const { data, error } = useApi<{ total: number; page: number; pages: number; entries: Entry[] }>(`/admin/audit?${query}`);
  return (
    <>
      <PageHead title="Audit log" note="Who did what, and when. Viewing this page is itself recorded. Child protection entries show only that something happened." />
      <div className="page grid gap-4">
        <label className="text-sm font-semibold text-plum">Area<select className="field max-w-xs" value={area} onChange={(e) => { setArea(e.target.value); setPage(1); }}><option value="">Everything</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
        {!data ? <Loading error={error} /> : (
          <>
            <div className="panel overflow-x-auto p-0 sm:p-0">
              <table className="w-full min-w-[48rem] text-left text-sm">
                <thead className="bg-pale/50 text-plum"><tr><th className="p-3">When</th><th className="p-3">Who</th><th className="p-3">What</th><th className="p-3">About</th><th className="p-3">Detail</th></tr></thead>
                <tbody>
                  {data.entries.map((e) => (
                    <tr key={e.id} className="border-t border-plum/10 align-top">
                      <td className="whitespace-nowrap p-3">{when(e.at)}</td>
                      <td className="p-3">{e.actor ?? "System or public link"}</td>
                      <td className="p-3 font-semibold text-plum">{e.action}</td>
                      <td className="p-3 text-xs">{e.targetType && `${e.targetType} ${e.targetId ?? ""}`}</td>
                      <td className="max-w-xs break-words p-3 text-xs">{e.detail}</td>
                    </tr>
                  ))}
                  {data.entries.length === 0 && <tr><td colSpan={5} className="p-3">Nothing recorded.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-3">
              <button className="btn-quiet" disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</button>
              <span className="text-sm">Page {data.page} of {data.pages} ({data.total} entries)</span>
              <button className="btn-quiet" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Older</button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
