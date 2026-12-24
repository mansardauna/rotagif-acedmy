"use client";
import Link from "@/components/cohort/Link";
import { useState } from "react";
import { useAction, useApi } from "@/lib/cohort/api";
import { day, label, when } from "@/lib/cohort/format";
import { toIso, useCan } from "@/lib/cohort/staff";
import { Field, Loading, Notice, Pill } from "./ui";

const Table = ({ head, children, min = "40rem" }: { head: string[]; children: React.ReactNode; min?: string }) => (
  <div className="panel overflow-x-auto p-0 sm:p-0">
    <table className="w-full text-left text-sm" style={{ minWidth: min }}>
      <thead className="bg-pale/50 text-plum"><tr>{head.map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);
const Row = ({ children }: { children: React.ReactNode }) => <tr className="border-t border-plum/10 align-top">{children}</tr>;
const Td = ({ children, className = "" }: { children?: React.ReactNode; className?: string }) => <td className={`p-3 ${className}`}>{children}</td>;

// ---------- Applications (PRD AP-03) ----------
type AppRow = { id: string; reference: string; name: string; status: string; child: boolean; possibleDuplicate: boolean; waiverWaiting: boolean; submittedAt: string };
const APP_FILTERS = [["", "All"], ["submitted", "New"], ["shortlisted", "Shortlisted"], ["info_requested", "Info requested"], ["waitlisted", "Waiting list"], ["offered", "Offered"], ["waiver", "Waivers to decide"], ["accepted", "Confirmed"], ["enrolled", "Enrolled"], ["declined", "Declined"]];

const BULK_MOVES = [["shortlisted", "Shortlist"], ["waitlisted", "Put on the waiting list"], ["offered", "Offer a place"], ["declined", "Decline"]];

export function Applications({ id }: { id: string }) {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const query = new URLSearchParams(Object.entries({ status, q }).filter(([, v]) => v)).toString();
  const { data, error, reload } = useApi<{ applications: AppRow[] }>(`/manage/cohorts/${id}/applications${query ? `?${query}` : ""}`);
  const [picked, setPicked] = useState<string[]>([]);
  const [result, setResult] = useState<{ text: string; bad?: boolean } | null>(null);
  const { run, busy, problem } = useAction();
  const toggle = (a: string) => setPicked((p) => (p.includes(a) ? p.filter((x) => x !== a) : [...p, a]));
  // Bulk decisions (PRD AD-02): each one still goes through the same checks, emails and audit as a single decision.
  async function bulk(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const to = String(f.get("to"));
    const name = BULK_MOVES.find(([v]) => v === to)?.[1] ?? to;
    if (!confirm(`${name}: ${picked.length} application${picked.length === 1 ? "" : "s"}? Applicants are emailed where that decision sends one.`)) return;
    const r = await run<{ done: string[]; failed: { id: string; error: string }[] }>(`/manage/cohorts/${id}/applications/bulk-decide`, "POST", { ids: picked, to, note: f.get("note") || undefined });
    if (!r) return;
    const names = (ids: string[]) => ids.map((x) => data?.applications.find((a) => a.id === x)?.name ?? x);
    setResult(r.failed.length
      ? { bad: true, text: `${r.done.length} done. Not changed: ${r.failed.map((x) => `${names([x.id])[0]} (${x.error})`).join("; ")}` }
      : { text: `${r.done.length} done.` });
    setPicked([]); reload();
  }
  return (
    <div className="grid gap-4">
      {result && <Notice tone={result.bad ? "error" : "info"}>{result.text}</Notice>}
      {problem && <Notice tone="error">{problem}</Notice>}
      {picked.length > 0 && (
        <form onSubmit={bulk} className="panel flex flex-wrap items-end gap-3 !py-4">
          <p className="self-center font-semibold text-plum">{picked.length} selected</p>
          <label className="text-sm font-semibold text-plum">Decision<select name="to" className="field">{BULK_MOVES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
          <label className="flex-1 text-sm font-semibold text-plum">Note to applicants (optional)<input name="note" className="field" /></label>
          <button className="btn" disabled={busy}>Apply</button>
          <button type="button" className="btn-quiet" onClick={() => setPicked([])}>Clear</button>
        </form>
      )}
      <div className="flex flex-wrap items-end gap-4">
        <label className="text-sm font-semibold text-plum">Show<select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>{APP_FILTERS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
        <Field label="Search name, email or reference" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!data ? <Loading error={error} /> : (
        <Table head={["", "Reference", "Applicant", "Sent", "Status", "Flags"]}>
          {data.applications.map((a) => (
            <Row key={a.id}>
              <Td><input type="checkbox" aria-label={`Select ${a.name}`} checked={picked.includes(a.id)} onChange={() => toggle(a.id)} /></Td>
              <Td><Link href={`/manage/applications/${a.id}`} className="link">{a.reference}</Link></Td>
              <Td className="font-semibold text-plum">{a.name}</Td>
              <Td>{day(a.submittedAt)}</Td>
              <Td><Pill state={a.status} /></Td>
              <Td><div className="flex flex-wrap gap-1">{a.child && <Pill state="pending">under 18</Pill>}{a.possibleDuplicate && <Pill state="late">possible duplicate</Pill>}{a.waiverWaiting && <Pill state="late">waiver request</Pill>}</div></Td>
            </Row>
          ))}
          {data.applications.length === 0 && <Row><Td>None.</Td></Row>}
        </Table>
      )}
    </div>
  );
}

// ---------- Sessions, register and absence explanations (PRD SE, AT) ----------
type SessionRow = { id: string; title: string; startsAt: string; endsAt: string; status: string; joinUrl: string; attendance: Record<string, number> };
type Appeal = { id: string; learner: string; session: string; sessionAt: string; status: string; reason: string; at: string };

export function Sessions({ id }: { id: string }) {
  const { data, error, reload } = useApi<{ sessions: SessionRow[] }>(`/teach/cohorts/${id}/sessions`);
  const appeals = useApi<{ appeals: Appeal[] }>(`/teach/cohorts/${id}/appeals`);
  const { run, problem, busy } = useAction();
  const [adding, setAdding] = useState(false);
  const can = useCan();
  const cohort = useApi<{ cohort: { facilitatorIds: string[] }; facilitators: { id: string; name: string }[] }>(`/manage/cohorts/${id}`);
  if (!data) return <Loading error={error} />;
  return (
    <div className="grid gap-6">
      {problem && <Notice tone="error">{problem}</Notice>}
      {appeals.data && appeals.data.appeals.length > 0 && (
        <section className="panel grid gap-3">
          <h2 className="text-xl">Absence explanations to decide</h2>
          {appeals.data.appeals.map((a) => (
            <form key={a.id} className="card grid gap-2" onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const upheld = f.get("upheld") === "yes";
              run(`/teach/attendance/${a.id}/appeal`, "POST", { upheld, ...(upheld && { newStatus: f.get("newStatus") }), note: f.get("note") }).then((ok) => ok && appeals.reload());
            }}>
              <p><b className="text-plum">{a.learner}</b>, {a.session} ({day(a.sessionAt)}), marked {a.status}</p>
              <p className="whitespace-pre-line">&ldquo;{a.reason}&rdquo;</p>
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-sm font-semibold text-plum">Decision<select name="upheld" className="field"><option value="yes">Accept: change the record</option><option value="no">Keep the record</option></select></label>
                <label className="text-sm font-semibold text-plum">Change to<select name="newStatus" className="field"><option value="excused">Excused</option><option value="present">Present</option><option value="late">Late</option></select></label>
                <label className="min-w-64 flex-1 text-sm font-semibold text-plum">Reason (the learner sees it)<input name="note" className="field" minLength={5} required /></label>
                <button className="btn" disabled={busy}>Decide</button>
              </div>
            </form>
          ))}
        </section>
      )}
      {/* Only administrators and programme managers may add, change or cancel sessions: the server refuses anyone else. */}
      {can.manage && <div className="flex justify-end"><button className="btn" onClick={() => setAdding(!adding)}>{adding ? "Close" : "Add a session"}</button></div>}
      {can.manage && adding && <SessionForm facilitators={assigned(cohort.data ?? undefined)} onSubmit={(body) => run(`/teach/cohorts/${id}/sessions`, "POST", body).then((ok) => { if (ok) { setAdding(false); reload(); } })} busy={busy} />}
      <Table head={["Session", "When", "Attendance", ""]}>
        {data.sessions.map((s) => (
          <Row key={s.id}>
            <Td className="font-semibold text-plum">{s.title} {s.status === "cancelled" && <Pill state="cancelled" />}</Td>
            <Td>{when(s.startsAt)}</Td>
            <Td>{Object.entries(s.attendance).map(([k, v]) => `${v} ${k}`).join(", ") || "—"}</Td>
            <Td><Link href={`/manage/sessions/${s.id}`} className="link">Register and details</Link></Td>
          </Row>
        ))}
        {data.sessions.length === 0 && <Row><Td>No sessions yet.</Td></Row>}
      </Table>
    </div>
  );
}

export type Material = { label: string; url: string };
export type SessionInput = { title: string; description: string; startsAt: string | null; endsAt: string | null; joinUrl: string; location: string; facilitatorIds: string[]; materials: Material[]; recordingUrl: string; attendanceRequired: boolean; changeNote?: string };

// The cohort's assigned facilitators, from the cohort workspace response.
export const assigned = (d?: { cohort: { facilitatorIds: string[] }; facilitators: { id: string; name: string }[] }) =>
  d ? d.facilitators.filter((f) => d.cohort.facilitatorIds.includes(f.id)) : [];

// Materials are typed one per line as "Label | https://link".
const materialsText = (m?: Material[]) => (m ?? []).map((x) => `${x.label} | ${x.url}`).join("\n");
function parseMaterials(text: string): Material[] | string {
  const out: Material[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [label, url] = line.split("|").map((x) => x.trim());
    if (!label || !url || !/^https:\/\/\S+$/.test(url)) return `Material "${line}": write it as Label | https://link`;
    out.push({ label, url });
  }
  return out;
}

export function SessionForm({ initial, onSubmit, busy, editing, facilitators = [] }: { initial?: Partial<SessionInput> & { startsLocal?: string; endsLocal?: string }; onSubmit: (b: SessionInput) => void; busy: boolean; editing?: boolean; facilitators?: { id: string; name: string }[] }) {
  const [bad, setBad] = useState("");
  return (
    <form className="panel grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const s = (k: string) => String(f.get(k) ?? "").trim();
      const materials = parseMaterials(String(f.get("materials") ?? ""));
      if (typeof materials === "string") return setBad(materials);
      setBad("");
      onSubmit({ title: s("title"), description: s("description"), startsAt: toIso(s("startsAt")), endsAt: toIso(s("endsAt")), joinUrl: s("joinUrl"), location: s("location"), facilitatorIds: f.getAll("facilitatorIds").map(String), materials, recordingUrl: s("recordingUrl"), attendanceRequired: f.get("attendanceRequired") === "on", ...(editing && s("changeNote") && { changeNote: s("changeNote") }) });
    }}>
      <Field label="Title" name="title" defaultValue={initial?.title} required />
      <Field label="Join link (https://)" name="joinUrl" type="url" defaultValue={initial?.joinUrl} />
      <Field label="Location (for in-person sessions)" name="location" defaultValue={initial?.location} />
      <Field label="Starts (your local time)" name="startsAt" type="datetime-local" defaultValue={initial?.startsLocal} required />
      <Field label="Ends" name="endsAt" type="datetime-local" defaultValue={initial?.endsLocal} required />
      <label className="text-sm font-semibold text-plum sm:col-span-2">Description<textarea name="description" className="field min-h-20" defaultValue={initial?.description} /></label>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-semibold text-plum">Facilitators for this session</legend>
        {facilitators.length === 0 ? <p className="text-sm">No facilitators are assigned to this cohort yet. Assign them in Settings.</p> : (
          <div className="flex flex-wrap gap-4">{facilitators.map((p) => <label key={p.id} className="flex gap-2 text-sm"><input type="checkbox" name="facilitatorIds" value={p.id} defaultChecked={initial?.facilitatorIds?.includes(p.id)} />{p.name}</label>)}</div>
        )}
      </fieldset>
      <label className="text-sm font-semibold text-plum sm:col-span-2">Materials, one per line as Label | https://link<textarea name="materials" className="field min-h-20" defaultValue={materialsText(initial?.materials)} /></label>
      <Field label="Recording link (after the session)" name="recordingUrl" type="url" defaultValue={initial?.recordingUrl} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="attendanceRequired" defaultChecked={initial?.attendanceRequired ?? true} />Counts towards attendance</label>
      {editing && <Field label="If the time or link changes, what should learners be told?" name="changeNote" />}
      {bad && <div className="sm:col-span-2"><Notice tone="error">{bad}</Notice></div>}
      <button className="btn justify-self-start" disabled={busy}>{editing ? "Save" : "Add session"}</button>
    </form>
  );
}

// ---------- Learners ----------
export function Learners({ id }: { id: string }) {
  const { data, error } = useApi<{ learners: { id: string; name: string; contact: string; accountStatus: string; enrolment: string }[] }>(`/manage/cohorts/${id}/learners`);
  if (!data) return <Loading error={error} />;
  return (
    <Table head={["Learner", "Signs in with", "Account", "Enrolment"]}>
      {data.learners.map((l) => <Row key={l.id}><Td className="font-semibold text-plum">{l.name}</Td><Td>{l.contact}</Td><Td><Pill state={l.accountStatus === "active" ? "accepted" : "late"}>{l.accountStatus.replace("_", " ")}</Pill></Td><Td>{l.enrolment}</Td></Row>)}
      {data.learners.length === 0 && <Row><Td>No one is enrolled yet.</Td></Row>}
    </Table>
  );
}

// ---------- Tasks and hand-ins (PRD AS) ----------
type TaskRow = { id: string; title: string; instructions: string; dueAt: string | null; answerType: string; required: boolean; published: boolean; maxScore?: number | null; rubric?: { criterion: string; points: number }[]; submissions: Record<string, number> };
// One rubric row per line, "What is checked | points".
function parseRubric(text: string) {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const [criterion, points] = l.split("|").map((x) => x.trim()); return { criterion, points: Number(points) || 0 }; });
}

export function Tasks({ id }: { id: string }) {
  const { data, error, reload } = useApi<{ tasks: TaskRow[] }>(`/teach/cohorts/${id}/tasks`);
  const [status, setStatus] = useState("submitted");
  const subs = useApi<{ submissions: { id: string; learner: string; task: string; attempt: number; at: string }[] }>(`/teach/cohorts/${id}/submissions?status=${status}`);
  const { run, problem, busy } = useAction();
  const [adding, setAdding] = useState(false);
  if (!data) return <Loading error={error} />;
  const body = (t: Partial<TaskRow>) => ({ title: t.title, instructions: t.instructions, dueAt: t.dueAt ?? null, answerType: t.answerType, required: t.required, published: t.published, maxScore: t.maxScore ?? null, rubric: t.rubric ?? [] });
  return (
    <div className="grid gap-6">
      {problem && <Notice tone="error">{problem}</Notice>}
      <section className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-xl">Hand-ins</h2>
          <label className="text-sm font-semibold text-plum">Show<select className="field" value={status} onChange={(e) => setStatus(e.target.value)}><option value="submitted">Waiting for review</option><option value="returned">Sent back</option><option value="accepted">Accepted</option></select></label>
        </div>
        {!subs.data ? <Loading error={subs.error} /> : (
          <Table head={["Learner", "Task", "Attempt", "Handed in"]}>
            {subs.data.submissions.map((s) => <Row key={s.id}><Td><Link href={`/manage/submissions/${s.id}`} className="link">{s.learner}</Link></Td><Td>{s.task}</Td><Td>{s.attempt}</Td><Td>{when(s.at)}</Td></Row>)}
            {subs.data.submissions.length === 0 && <Row><Td>None.</Td></Row>}
          </Table>
        )}
      </section>
      <section className="grid gap-3">
        <div className="flex justify-between gap-3"><h2 className="text-xl">Tasks</h2><button className="btn" onClick={() => setAdding(!adding)}>{adding ? "Close" : "Add a task"}</button></div>
        {adding && (
          <form className="panel grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const rubric = parseRubric(String(f.get("rubric") ?? ""));
            const typedMax = f.get("maxScore") ? Number(f.get("maxScore")) : null;
            const maxScore = rubric.length ? rubric.reduce((a, r) => a + r.points, 0) : typedMax;
            run(`/teach/cohorts/${id}/tasks`, "POST", { title: f.get("title"), instructions: f.get("instructions"), dueAt: toIso(String(f.get("dueAt") ?? "")), answerType: f.get("answerType"), required: f.get("required") === "on", published: f.get("published") === "on", maxScore, rubric })
              .then((ok) => { if (ok) { setAdding(false); reload(); } });
          }}>
            <Field label="Title" name="title" required />
            <Field label="Due (optional)" name="dueAt" type="datetime-local" />
            <label className="text-sm font-semibold text-plum sm:col-span-2">Instructions<textarea name="instructions" className="field min-h-28" /></label>
            <label className="text-sm font-semibold text-plum">Learners answer with<select name="answerType" className="field" defaultValue="text_or_link"><option value="text_or_link">Text or a link</option><option value="text">Text</option><option value="link">A link</option></select></label>
            <Field label="Out of (optional score)" name="maxScore" type="number" min={1} max={1000} />
            <label className="text-sm font-semibold text-plum sm:col-span-2">Rubric (optional, one row per line: what is checked | points)<textarea name="rubric" className="field min-h-20" placeholder={"Explains who the user is | 4\nShows at least two interview quotes | 6"} /></label>
            <div className="grid gap-2 self-end"><label className="flex gap-2 text-sm"><input type="checkbox" name="required" defaultChecked />Required for the certificate</label><label className="flex gap-2 text-sm"><input type="checkbox" name="published" />Show to learners now</label></div>
            <button className="btn justify-self-start" disabled={busy}>Add task</button>
          </form>
        )}
        <Table head={["Task", "Due", "Hand-ins", "Shown to learners"]}>
          {data.tasks.map((t) => (
            <Row key={t.id}>
              <Td className="font-semibold text-plum">{t.title}{!t.required && <span className="block text-xs font-normal">optional</span>}{t.maxScore != null && <span className="block text-xs font-normal">Scored out of {t.maxScore}{t.rubric?.length ? `, ${t.rubric.length}-row rubric` : ""}</span>}</Td>
              <Td>{t.dueAt ? when(t.dueAt) : "—"}</Td>
              <Td>{Object.entries(t.submissions).map(([k, v]) => `${v} ${k}`).join(", ") || "—"}</Td>
              <Td><button className="link" disabled={busy} onClick={() => run(`/teach/tasks/${t.id}`, "PUT", body({ ...t, published: !t.published })).then(reload)}>{t.published ? "Shown: hide" : "Hidden: show"}</button></Td>
            </Row>
          ))}
          {data.tasks.length === 0 && <Row><Td>No tasks yet.</Td></Row>}
        </Table>
      </section>
    </div>
  );
}

// ---------- Projects (PRD PJ) ----------
export function Projects({ id }: { id: string }) {
  const { data, error } = useApi<{ projects: { id: string; learner: string; title: string; review: string; showcase: string; updated: string }[] }>(`/teach/cohorts/${id}/projects`);
  if (!data) return <Loading error={error} />;
  return (
    <Table head={["Learner", "Project", "Review", "Public page", "Updated"]}>
      {data.projects.map((p) => (
        <Row key={p.id}>
          <Td className="font-semibold text-plum">{p.learner}</Td>
          <Td><Link href={`/manage/projects/${p.id}`} className="link">{p.title}</Link></Td>
          <Td><Pill state={p.review} /></Td>
          <Td>{p.showcase === "none" ? "—" : <Pill state={p.showcase} />}</Td>
          <Td>{day(p.updated)}</Td>
        </Row>
      ))}
      {data.projects.length === 0 && <Row><Td>No projects started yet.</Td></Row>}
    </Table>
  );
}

// ---------- Resources and announcements ----------
type Resource = { id: string; title: string; kind: string; url: string; note: string; published: boolean };
type Announcement = { id: string; title: string; body: string; urgent: boolean; publishedAt: string | null };
const KINDS = ["guide", "slides", "template", "recording", "classroom", "link"];

export function Content({ id }: { id: string }) {
  const { data, error, reload } = useApi<{ resources: Resource[]; announcements: Announcement[] }>(`/content/cohorts/${id}/resources`);
  const { run, problem, busy } = useAction();
  if (!data) return <Loading error={error} />;
  const resourceBody = (r: Resource) => ({ title: r.title, kind: r.kind, url: r.url, note: r.note ?? "", published: r.published });
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {problem && <div className="lg:col-span-2"><Notice tone="error">{problem}</Notice></div>}
      <section className="grid content-start gap-3">
        <h2 className="text-xl">Resources</h2>
        <form className="panel grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          run(`/content/cohorts/${id}/resources`, "POST", { title: f.get("title"), kind: f.get("kind"), url: f.get("url"), note: f.get("note") ?? "", published: f.get("published") === "on" }).then((ok) => { if (ok) { form.reset(); reload(); } });
        }}>
          <Field label="Title" name="title" required />
          <label className="text-sm font-semibold text-plum">Kind<select name="kind" className="field">{KINDS.map((k) => <option key={k} value={k}>{label(k)}</option>)}</select></label>
          <Field label="Link (https://)" name="url" type="url" required />
          <Field label="Note (optional)" name="note" />
          <label className="flex gap-2 text-sm"><input type="checkbox" name="published" />Show to learners now</label>
          <button className="btn justify-self-start" disabled={busy}>Add resource</button>
        </form>
        <ul className="grid gap-2">
          {data.resources.map((r) => (
            <li key={r.id} className="panel flex flex-wrap items-center justify-between gap-2">
              <span><a href={r.url} className="link" target="_blank" rel="noopener noreferrer">{r.title}</a> <span className="text-xs">{label(r.kind)}</span></span>
              <button className="link" disabled={busy} onClick={() => run(`/content/resources/${r.id}`, "PUT", resourceBody({ ...r, published: !r.published })).then(reload)}>{r.published ? "Shown: hide" : "Hidden: show"}</button>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid content-start gap-3">
        <h2 className="text-xl">Announcements</h2>
        <form className="panel grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          run(`/content/cohorts/${id}/announcements`, "POST", { title: f.get("title"), body: f.get("body"), urgent: f.get("urgent") === "on", publish: f.get("publish") === "on" }).then((ok) => { if (ok) { form.reset(); reload(); } });
        }}>
          <Field label="Title" name="title" required />
          <label className="text-sm font-semibold text-plum">Message<textarea name="body" className="field min-h-24" required /></label>
          <label className="flex gap-2 text-sm"><input type="checkbox" name="urgent" />Urgent: also email every learner</label>
          <label className="flex gap-2 text-sm"><input type="checkbox" name="publish" />Publish now</label>
          <button className="btn justify-self-start" disabled={busy}>Save announcement</button>
        </form>
        <ul className="grid gap-2">
          {data.announcements.map((n) => (
            <li key={n.id} className="panel">
              <p className="font-semibold text-plum">{n.urgent && "Urgent: "}{n.title}</p>
              <p className="text-xs">{n.publishedAt ? `Published ${day(n.publishedAt)}` : "Draft"}</p>
              <p className="mt-1 whitespace-pre-line">{n.body}</p>
              {!n.publishedAt && <button className="link mt-2" disabled={busy} onClick={() => run(`/content/announcements/${n.id}/publish`, "POST", {}).then(reload)}>Publish</button>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

// ---------- Certificates (PRD CE-01) ----------
type CertRow = { userId: string; name: string; ready: boolean; requirements: { key: string; label: string; state: string; detail: string }[]; certificate: { code: string; revoked: boolean } | null };

export function Certificates({ id }: { id: string }) {
  const { data, error, reload } = useApi<{ learners: CertRow[] }>(`/content/cohorts/${id}/certificates`);
  const { run, problem, busy } = useAction();
  if (!data) return <Loading error={error} />;
  return (
    <div className="grid gap-4">
      <p>A certificate is only issued when every requirement is met. What was checked is kept with it.</p>
      {problem && <Notice tone="error">{problem}</Notice>}
      <Table head={["Learner", "Requirements", "Certificate"]}>
        {data.learners.map((l) => (
          <Row key={l.userId}>
            <Td className="font-semibold text-plum">{l.name}</Td>
            <Td><ul className="grid gap-1">{l.requirements.map((r) => <li key={r.key}><Pill state={r.state} /> {r.label}: {r.detail}</li>)}</ul></Td>
            <Td>
              {l.certificate ? (
                l.certificate.revoked ? (
                  <div className="grid gap-1">
                    <Pill state="declined">revoked</Pill>
                    {l.ready && <button className="btn justify-self-start" disabled={busy} onClick={() => run(`/content/cohorts/${id}/certificates/${l.userId}`, "POST", {}).then(reload)}>Issue again</button>}
                  </div>
                ) : (
                  <div className="grid gap-1">
                    <Link href={`/verify/${l.certificate.code}`} className="link">{l.certificate.code}</Link>
                    <button className="link justify-self-start text-xs" disabled={busy} onClick={() => { const reason = prompt("Why is this certificate being withdrawn? This is recorded."); if (reason) run(`/content/certificates/${l.certificate!.code}/revoke`, "POST", { reason }).then(reload); }}>Revoke</button>
                  </div>
                )
              ) : l.ready ? <button className="btn" disabled={busy} onClick={() => run(`/content/cohorts/${id}/certificates/${l.userId}`, "POST", {}).then(reload)}>Issue</button> : "Not ready"}
            </Td>
          </Row>
        ))}
        {data.learners.length === 0 && <Row><Td>No one is enrolled.</Td></Row>}
      </Table>
    </div>
  );
}

// ---------- Community moderation (PRD CM-01, SA-01) ----------
type ModPost = { id: string; author: string; staff: boolean; text: string; at: string; status: string; hiddenReason?: string; reports: { reason: string; at: string }[]; replies?: ModPost[]; parentId?: string | null };

export function Community({ id }: { id: string }) {
  const { data, error, reload } = useApi<{ posts: ModPost[] }>(`/teach/cohorts/${id}/community`);
  const { run, problem, busy } = useAction();
  const [show, setShow] = useState("attention");
  if (!data) return <Loading error={error} />;
  const flat = data.posts.flatMap((p) => [p, ...(p.replies ?? [])]);
  const needs = (p: ModPost) => p.status === "pending" || p.status === "hidden" || p.reports.length > 0;
  const list = show === "attention" ? flat.filter(needs) : flat;
  const act = (p: ModPost, action: string) => {
    const reason = action === "hide" ? prompt("Why is it hidden? (kept in the audit log)") ?? "" : undefined;
    if (action === "hide" && !reason) return;
    run(`/teach/community/${p.id}/moderate`, "POST", { action, ...(reason && { reason }) }).then(reload);
  };
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-2xl text-sm">Posts by learners under 18 wait here until someone approves them. Three reports hide a post until it is looked at. There are no private messages.</p>
        <label className="text-sm font-semibold text-plum">Show<select className="field" value={show} onChange={(e) => setShow(e.target.value)}><option value="attention">Needs a look</option><option value="all">Everything</option></select></label>
      </div>
      {problem && <Notice tone="error">{problem}</Notice>}
      <Table head={["Post", "By", "Status", "Reports", ""]}>
        {list.map((p) => (
          <Row key={p.id}>
            <Td className="max-w-md whitespace-pre-line">{p.text}{p.parentId && <span className="block text-xs">(a reply)</span>}</Td>
            <Td>{p.author}{p.staff && " (staff)"}<span className="block text-xs">{when(p.at)}</span></Td>
            <Td><Pill state={p.status === "visible" ? "accepted" : p.status === "hidden" ? "declined" : "pending"}>{p.status === "visible" ? "Visible" : p.status === "hidden" ? "Hidden" : "Waiting"}</Pill>{p.hiddenReason && <span className="block text-xs">{p.hiddenReason}</span>}</Td>
            <Td>{p.reports.length ? p.reports.map((r, n) => <span key={n} className="block text-xs">{r.reason}</span>) : "—"}</Td>
            <Td><div className="flex flex-wrap gap-2">
              {p.status === "pending" && <button className="link" disabled={busy} onClick={() => act(p, "approve")}>Approve</button>}
              {p.status !== "hidden" && <button className="link" disabled={busy} onClick={() => act(p, "hide")}>Hide</button>}
              {p.status === "hidden" && <button className="link" disabled={busy} onClick={() => act(p, "restore")}>Restore</button>}
            </div></Td>
          </Row>
        ))}
        {list.length === 0 && <Row><Td>Nothing needs a look.</Td></Row>}
      </Table>
    </div>
  );
}
