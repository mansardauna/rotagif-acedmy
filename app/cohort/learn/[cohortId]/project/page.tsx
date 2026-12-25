"use client";
import Link from "@/components/cohort/Link";
import { useEffect, useState } from "react";
import { api } from "@/lib/cohort/api";
import { useCohortApi } from "@/lib/cohort/learn";
import { formData, label, when } from "@/lib/cohort/format";
import Icon from "@/components/cohort/Icon";
import { Field, Loading, Notice, Pill } from "@/components/cohort/ui";

type Milestone = { title: string; status: "todo" | "doing" | "done" };
type Project = {
  id: string; title: string; problem: string; description: string; milestones: Milestone[];
  updates: { note: string; links: string[]; at: string }[]; evidence: { label: string; url: string; at: string }[];
  review: string; finalSubmittedAt: string | null; feedback: { text: string; at: string }[]; version: number;
  showcase: { status: string; draft: Record<string, unknown> | null; url: string | null; history: { type: string; note?: string; at: string }[] };
};

const SHOWCASE_SAYS: Record<string, string> = {
  none: "Your project is private. When it is approved you can choose to show it on a public ROTAGI page.",
  guardian_pending: "Waiting for your parent or guardian to agree.",
  in_review: "Waiting for ROTAGI staff to check your page.",
  published: "Your page is public.",
  unpublished: "Your page was taken down.",
  declined: "Your page was not published.",
};

// Suggested checkpoints for a new project. They are only saved when the learner saves or ticks one.
const STARTER: Milestone[] = [
  "Write down the problem and who has it", "Talk to two people who have the problem", "Sketch your first idea",
  "Build a first version", "Test it with someone and improve it", "Hand it in for review",
].map((title) => ({ title, status: "todo" }));

export default function ProjectPage() {
  const { cohortId, data, error } = useCohortApi<{ project: Project }>("/project");
  const [p, setP] = useState<Project | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [say, setSay] = useState<{ text: string; bad?: boolean } | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- copy the loaded project into editable state
  useEffect(() => { if (data) { setP(data.project); setMilestones(data.project.milestones.length ? data.project.milestones : STARTER); } }, [data]);
  if (!p) return <Loading error={error} />;

  const base = `/learn/${cohortId}/project`;
  const editable = ["draft", "changes_requested", "not_started"].includes(p.review);
  const run = async (fn: () => Promise<{ project: Project }>, ok: string) => {
    try { const r = await fn(); setP(r.project); setMilestones(r.project.milestones); setSay({ text: ok }); }
    catch (e) { setSay({ text: (e as Error).message, bad: true }); }
  };
  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = formData(e);
    run(() => api(base, "PUT", { title: f.title, problem: f.problem, description: f.description, milestones: milestones.filter((m) => m.title.trim()), version: p.version }), "Draft saved.");
  };
  const post = (path: string, ok: string, body: unknown = {}) => run(() => api(`${base}${path}`, "POST", body), ok);
  // Ticking a checkpoint saves straight away, like a checklist.
  const tick = (i: number) => {
    const next = milestones.map((m, j) => (j === i ? { ...m, status: m.status === "done" ? "todo" : "done" } as Milestone : m));
    setMilestones(next);
    run(() => api(base, "PUT", { title: p.title, problem: p.problem, description: p.description, milestones: next.filter((m) => m.title.trim()), version: p.version }), "Checkpoint saved.");
  };
  const done = milestones.filter((m) => m.status === "done").length;

  return (
    <>
      <header className="page page-head !pb-0">
        <p className="kicker">Capstone project</p>
        <h1 className="title mt-2">Your capstone project</h1>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><b className="font-semibold text-plum">{p.title || "Name your project"}</b> · Status <Pill state={p.review === "draft" ? "pending" : p.review}>{label(p.review)}</Pill></p>
      </header>
      <div className="page grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="grid content-start gap-6">
          {say && <Notice tone={say.bad ? "error" : "info"}>{say.text}</Notice>}
          {p.feedback.length > 0 && (
            <section className="card">
              <h2 className="text-lg">Feedback from your facilitator</h2>
              {p.feedback.slice().reverse().map((f, i) => <p key={i} className="mt-2"><span className="text-xs font-semibold">{when(f.at)}</span><br />{f.text}</p>)}
            </section>
          )}
          <form onSubmit={save} className="panel grid gap-4">
            <h2 className="text-base font-semibold">About your project</h2>
            <fieldset disabled={!editable} className="grid gap-4">
              <Field label="Project title" name="title" defaultValue={p.title} maxLength={120} />
              <label className="text-sm font-semibold text-plum">What problem does it solve, and for whom?<textarea name="problem" className="field min-h-24" defaultValue={p.problem} /></label>
              <label className="text-sm font-semibold text-plum">Project summary<textarea name="description" className="field min-h-32" defaultValue={p.description} /></label>
              <div>
                <p className="text-sm font-semibold text-plum">Milestones</p>
                <ul className="mt-2 grid gap-2">
                  {milestones.map((m, i) => (
                    <li key={i} className="flex gap-2">
                      <input className="field mt-0" aria-label={`Milestone ${i + 1}`} value={m.title} onChange={(e) => setMilestones(milestones.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                      <select className="field mt-0 w-32" aria-label="Status" value={m.status} onChange={(e) => setMilestones(milestones.map((x, j) => (j === i ? { ...x, status: e.target.value as Milestone["status"] } : x)))}>
                        <option value="todo">To do</option><option value="doing">Doing</option><option value="done">Done</option>
                      </select>
                    </li>
                  ))}
                </ul>
                <button type="button" className="link mt-2" onClick={() => setMilestones([...milestones, { title: "", status: "todo" }])}>Add a milestone</button>
              </div>
              <div className="flex flex-wrap gap-3">
                <button className="btn">Save draft</button>
                <button type="button" className="btn-quiet" onClick={() => confirm("Hand in your project for review? You cannot edit it while it is being reviewed.") && post("/submit", "Handed in. Your facilitator will review it.")}>Hand in for review</button>
              </div>
            </fieldset>
            {!editable && <p className="text-sm">{p.review === "approved" ? "Approved, so it is now frozen." : "Handed in. You can edit again if changes are requested."}</p>}
          </form>

          <section className="panel grid gap-4">
            <h2 className="text-base font-semibold">Progress updates</h2>
            <form onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; const f = formData(e); post("/updates", "Update added.", { note: f.note, links: f.link ? [f.link] : [] }).then(() => form.reset()); }} className="grid gap-3">
              <label className="text-sm font-semibold text-plum">What did you do this week?<textarea name="note" className="field min-h-20" minLength={3} required /></label>
              <Field label="Link (optional)" name="link" type="url" placeholder="https://" />
              <button className="btn-quiet justify-self-start">Add update</button>
            </form>
            <ul className="grid gap-3">{p.updates.map((u, i) => <li key={i} className="border-t border-plum/10 pt-3"><p className="text-xs font-semibold">{when(u.at)}</p><p className="whitespace-pre-line">{u.note}</p>{u.links.map((l) => <a key={l} href={l} className="link text-sm" target="_blank" rel="noopener noreferrer">{l}</a>)}</li>)}</ul>
          </section>
        </div>

        <div className="grid content-start gap-6">
          <section className="panel">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-base font-semibold">Checkpoints</h2>
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/70">{done} of {milestones.length}</span>
            </div>
            {milestones.length === 0 ? <p className="mt-2 text-sm">Add milestones on the left to track your build step by step.</p> : (
              <ul className="mt-3 grid gap-3">
                {milestones.map((m, i) => m.title.trim() && (
                  <li key={i}>
                    <button type="button" disabled={!editable} onClick={() => tick(i)} className="flex items-start gap-3 text-left disabled:cursor-default">
                      <span className="check mt-0.5" data-done={m.status === "done"} aria-hidden="true">{m.status === "done" && <Icon name="check" size={12} />}</span>
                      <span className={m.status === "done" ? "text-ink/60 line-through" : "text-plum"}>{m.title}{m.status === "doing" && <span className="ml-2 text-xs text-brand-dark">In progress</span>}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-ink/80">Checkpoints help you and your facilitator see progress. Your project counts towards completion once it is handed in and approved.</p>
          </section>
          <section className="panel grid gap-3">
            <h2 className="text-base font-semibold">Evidence</h2>
            <p className="text-sm">Files stay private in the ROTAGI Google Drive folder you were given. Add a link to each file here; only you and staff can see them.</p>
            <ul className="grid gap-2">{p.evidence.map((e, i) => <li key={i}><a href={e.url} className="link" target="_blank" rel="noopener noreferrer">{e.label}</a></li>)}</ul>
            <form onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; post("/evidence", "Evidence added.", formData(e)).then(() => form.reset()); }} className="grid gap-3">
              <Field label="What is it?" name="label" minLength={2} required />
              <Field label="Google Drive link" name="url" type="url" placeholder="https://drive.google.com/…" required />
              <button className="btn-quiet justify-self-start">Add evidence</button>
            </form>
          </section>
          <Showcase p={p} onRequest={(body) => post("/showcase", "Sent. We will let you know.", body)} onWithdraw={() => confirm("Take your public page down?") && post("/showcase/withdraw", "Your page is no longer public.")} />
        </div>
      </div>
    </>
  );
}

function Showcase({ p, onRequest, onWithdraw }: { p: Project; onRequest: (body: unknown) => void; onWithdraw: () => void }) {
  const [open, setOpen] = useState(false);
  const status = p.showcase.status;
  const canAsk = p.review === "approved" && !["in_review", "guardian_pending", "published"].includes(status);
  return (
    <section className="panel grid gap-3">
      <h2 className="text-base font-semibold">Public showcase</h2>
      <p>{SHOWCASE_SAYS[status] ?? label(status)}</p>
      <p className="text-sm">Public publication requires learner permission, staff review and guardian consent where applicable.</p>
      {p.showcase.url && <Link href={p.showcase.url} className="link">See your public page</Link>}
      {["in_review", "guardian_pending", "published"].includes(status) && <button className="btn-quiet justify-self-start" onClick={onWithdraw}>Take it down</button>}
      {canAsk && !open && <button className="btn justify-self-start" onClick={() => setOpen(true)}>Show my project publicly</button>}
      {canAsk && open && (
        <form className="grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          onRequest({
            displayName: f.get("displayName"), title: f.get("title"), problem: f.get("problem"), solution: f.get("solution"),
            skills: String(f.get("skills")).split(",").map((s) => s.trim()).filter(Boolean),
            demoUrl: f.get("demoUrl") || "",
            imageUrls: String(f.get("imageUrls") ?? "").split(/\r?\n/).map((u) => u.trim()).filter(Boolean),
            agreeRights: f.get("agreeRights") === "on", wantPublic: true,
          });
        }}>
          <p className="text-sm">Only what you write here is shown. Never include your surname, school, phone, address or photos of people.</p>
          <Field label="Name to show (first name or nickname)" name="displayName" required />
          <Field label="Project title" name="title" defaultValue={p.title} required />
          <label className="text-sm font-semibold text-plum">The problem<textarea name="problem" className="field min-h-20" minLength={20} defaultValue={p.problem} required /></label>
          <label className="text-sm font-semibold text-plum">What you built<textarea name="solution" className="field min-h-20" minLength={20} required /></label>
          <Field label="Skills you used (separate with commas)" name="skills" required />
          <label className="text-sm font-semibold text-plum">Screenshot links (optional, one per line, up to 4, https only, not Drive links)<textarea name="imageUrls" className="field min-h-16" placeholder="https://…" /></label>
          <Field label="Project link (optional, not a Drive link)" name="demoUrl" type="url" placeholder="https://" />
          <label className="flex gap-3 text-sm"><input type="checkbox" name="agreeRights" required /> This is my own work, and I agree to ROTAGI showing this page until I take it down.</label>
          <div className="flex gap-2"><button className="btn">Send for checking</button><button type="button" className="btn-quiet" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      )}
    </section>
  );
}
