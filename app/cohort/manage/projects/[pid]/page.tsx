"use client";
import Link from "@/components/cohort/Link";
import { useParams } from "next/navigation";
import { useAction, useApi } from "@/lib/cohort/api";
import { label, when } from "@/lib/cohort/format";
import { useCan } from "@/lib/cohort/staff";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice, Pill } from "@/components/cohort/ui";

type Draft = { displayName: string; title: string; problem: string; solution: string; skills: string[]; imageUrls?: string[]; demoUrl?: string };
type Project = {
  id: string; learner: string; child: boolean; guardianShowcaseConsent: boolean | null;
  title: string; problem: string; description: string; milestones: { title: string; status: string }[];
  updates: { note: string; links: string[]; at: string }[]; evidence: { label: string; url: string; at: string }[];
  review: string; finalSubmittedAt: string | null; feedback: { text: string; at: string; by: string }[];
  showcase: { status: string; draft: Draft | null; url: string | null; slug?: string; history: { type: string; note?: string; at: string; by: string | null }[] };
};

export default function ProjectReview() {
  const { pid } = useParams<{ pid: string }>();
  const can = useCan();
  const { data, error, reload } = useApi<{ project: Project }>(`/teach/projects/${pid}`);
  const { run, problem, busy } = useAction();
  if (!data) return <Loading error={error} />;
  const p = data.project;
  const d = p.showcase.draft;
  const showcase = (action: string, ask?: string) => {
    const note = ask ? prompt(ask) : "";
    if (ask && !note) return;
    run(`/teach/projects/${pid}/showcase`, "POST", { action, note }).then((ok) => ok && reload());
  };

  return (
    <>
      <PageHead title={p.title || "(no title yet)"} note={<>{p.learner}{p.child && " (under 18)"} · <Pill state={p.review} /></>} />
      <div className="page grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="grid content-start gap-6">
          {problem && <Notice tone="error">{problem}</Notice>}
          <section className="panel grid gap-3">
            <h2 className="text-xl">The project</h2>
            <div><p className="text-sm font-semibold text-plum">Problem</p><p className="whitespace-pre-line">{p.problem || "—"}</p></div>
            <div><p className="text-sm font-semibold text-plum">What they are making</p><p className="whitespace-pre-line">{p.description || "—"}</p></div>
            {p.milestones.length > 0 && <ul className="grid gap-1">{p.milestones.map((m, i) => <li key={i}><Pill state={m.status === "done" ? "accepted" : "pending"}>{m.status}</Pill> {m.title}</li>)}</ul>}
          </section>
          <section className="panel grid gap-2">
            <h2 className="text-xl">Evidence (private)</h2>
            {p.evidence.length === 0 ? <p>None yet.</p> : p.evidence.map((e, i) => <a key={i} href={e.url} className="link" target="_blank" rel="noopener noreferrer">{e.label}</a>)}
          </section>
          <section className="panel grid gap-3">
            <h2 className="text-xl">Updates</h2>
            {p.updates.length === 0 ? <p>None yet.</p> : p.updates.map((u, i) => <div key={i}><p className="text-xs font-semibold">{when(u.at)}</p><p className="whitespace-pre-line">{u.note}</p></div>)}
          </section>
        </div>

        <div className="grid content-start gap-6">
          <form className="panel grid gap-3" onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            run(`/teach/projects/${pid}/review`, "POST", { outcome: f.get("outcome"), text: f.get("text") }).then((ok) => { if (ok) { form.reset(); reload(); } });
          }}>
            <h2 className="text-xl">Feedback</h2>
            <label className="text-sm font-semibold text-plum">Outcome<select name="outcome" className="field">
              <option value="comment">Comment only</option>
              {p.review === "submitted" && <><option value="changes_requested">Ask for changes</option><option value="approved">Approve the final project</option></>}
            </select></label>
            <label className="text-sm font-semibold text-plum">Feedback<textarea name="text" className="field min-h-24" /></label>
            <button className="btn justify-self-start" disabled={busy}>Save</button>
            {p.feedback.slice().reverse().map((f, i) => <p key={i} className="text-sm"><b>{f.by}</b> · {when(f.at)}<br />{f.text}</p>)}
          </form>

          <section className="panel grid gap-3">
            <h2 className="text-xl">Public showcase</h2>
            <p>Status: <Pill state={p.showcase.status}>{label(p.showcase.status)}</Pill></p>
            {p.child && <p className="text-sm">Guardian permission for a public page: {p.guardianShowcaseConsent ? "given" : "not given"}.</p>}
            {d && (
              <div className="card grid gap-1 text-sm">
                <p className="text-lg text-plum">{d.title}</p>
                <p>Shown as <b>{d.displayName}</b></p>
                <p><b>Problem:</b> {d.problem}</p>
                <p><b>Built:</b> {d.solution}</p>
                <p><b>Skills:</b> {d.skills.join(", ")}</p>
                {d.demoUrl && <p><b>Demo:</b> {d.demoUrl}</p>}
              </div>
            )}
            {p.showcase.status === "in_review" && (can.manage
              ? <div className="flex flex-wrap gap-2"><button className="btn" disabled={busy} onClick={() => showcase("publish")}>Publish this page</button><button className="btn-quiet" disabled={busy} onClick={() => showcase("decline", "Why is it not being published? The learner sees this.")}>Do not publish</button></div>
              : <p className="text-sm">A programme manager approves public pages.</p>)}
            {p.showcase.status === "published" && p.showcase.slug && (
              <div className="flex flex-wrap gap-2">
                <Link href={`/showcase/${p.showcase.slug}`} className="btn-quiet">View public page</Link>
                {can.manage && <button className="btn-quiet" disabled={busy} onClick={() => showcase("unpublish", "Why is it being taken down? This is recorded.")}>Take down</button>}
              </div>
            )}
            <ol className="grid gap-1 text-xs">{p.showcase.history.slice().reverse().map((h, i) => <li key={i}>{when(h.at)} · {label(h.type)}{h.by && ` · ${h.by}`}{h.note && `: ${h.note}`}</li>)}</ol>
          </section>
        </div>
      </div>
    </>
  );
}
