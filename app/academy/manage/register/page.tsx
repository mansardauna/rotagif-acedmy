"use client";
import { to } from "@/lib/lms/nav";
import Link from "@/components/lms/Link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useApi } from "@/lib/lms/api";
import { useAction } from "@/lib/lms/studio";
import { Loading } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import RegisterForm, { type EntryFields, type EntryStatus, type Kind, type Visibility, EntryPill, KINDS, VISIBILITY } from "@/components/lms/RegisterForm";

type Row = { id: string; kind: Kind; title: string; programme: string; youtubeId: string | null; visibility: Visibility; captions: boolean; transcriptReady: boolean; status: EntryStatus; usedIn: number; liveIn: number };

const SHOW = [["all", "Everything"], ["proposed", "Waiting for approval"], ["approved", "Approved"], ["retired", "Retired"]];

export default function Register() {
  return <Suspense fallback={<Loading error={null} />}><List /></Suspense>;
}

function List() {
  const params = useSearchParams();
  const router = useRouter();
  const [show, setShow] = useState("all");
  const [kind, setKind] = useState("all");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(params.get("add") === "video");
  const { data, error } = useApi<{ entries: Row[] }>(`/register?${new URLSearchParams({ status: show, kind, q })}`);
  const { run, problem, busy } = useAction();

  async function add(fields: EntryFields) {
    const made = await run<{ id: string }>("/register", "POST", fields);
    if (made) router.push(to(`/manage/register/${made.id}`));
  }

  return (
    <>
      <PageHead title="Content register" note="Every instructional video and source file: where the original is kept, who controls it, its rights and whether it is approved. A lesson video must be approved here before the lesson can be released.">
        {!adding && <button className="btn" onClick={() => setAdding(true)}>Record material</button>}
      </PageHead>
      <div className="page grid gap-5">
        {adding && (
          <section className="panel grid max-w-2xl gap-3">
            <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Record material</h2><button className="btn-quiet" onClick={() => setAdding(false)}>Cancel</button></div>
            <p className="text-sm">A Course Approver who did not record it then approves it.</p>
            <RegisterForm start={{ youtubeId: params.get("youtubeId") }} submit={add} busy={busy} problem={problem} label="Record for approval" />
          </section>
        )}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
          {SHOW.map(([key, label]) => (
            <button key={key} aria-pressed={show === key} onClick={() => setShow(key)} className="pill">{label}</button>
          ))}
        </div>
        <form className="flex max-w-2xl flex-wrap gap-3" role="search" onSubmit={(e) => { e.preventDefault(); setQ(String(new FormData(e.currentTarget).get("q") ?? "")); }}>
          <label className="min-w-48 flex-1"><span className="sr-only">Search by title, programme or video ID</span>
            <input type="search" name="q" className="field !mt-0" placeholder="Title, programme or video ID" maxLength={100} />
          </label>
          <label><span className="sr-only">Type</span>
            <select className="field !mt-0" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">All types</option>
              {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <button className="btn">Search</button>
        </form>
        {!data ? <Loading error={error} /> : !data.entries.length ? <p className="panel">Nothing recorded{show !== "all" || q || kind !== "all" ? " that matches" : " yet"}.</p> : (
          <div className="panel overflow-x-auto !p-0">
            <table className="w-full text-left">
              <thead className="border-b border-line text-xs uppercase tracking-wider">
                <tr><th className="p-4">Material</th><th className="p-4 max-md:hidden">Programme</th><th className="p-4 max-sm:hidden">Video</th><th className="p-4">Status</th><th className="p-4 max-md:hidden">Used in</th></tr>
              </thead>
              <tbody>
                {data.entries.map((e) => (
                  <tr key={e.id} className="border-b border-line last:border-0 hover:bg-pale/30">
                    <td className="p-4"><Link href={`/manage/register/${e.id}`} className="font-semibold text-plum hover:text-brand-dark">{e.title}</Link><span className="block text-sm">{KINDS[e.kind]}</span></td>
                    <td className="p-4 text-sm max-md:hidden">{e.programme || "—"}</td>
                    <td className="p-4 text-sm max-sm:hidden">{e.kind === "video" ? <>{VISIBILITY[e.visibility]} · {[e.captions && "captions", e.transcriptReady && "transcript"].filter(Boolean).join(", ") || <b className="text-brand-dark">no captions or transcript</b>}</> : "—"}</td>
                    <td className="p-4"><EntryPill status={e.status} /></td>
                    <td className="p-4 text-sm max-md:hidden">{e.kind === "video" ? `${e.usedIn} lesson${e.usedIn === 1 ? "" : "s"}${e.liveIn ? ` (${e.liveIn} live)` : ""}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
