"use client";
import { useState } from "react";
import { useAction } from "@/lib/cohort/api";
import { toIso, toLocal } from "@/lib/cohort/staff";
import { Field, Notice } from "./ui";

export type Cohort = {
  id?: string; slug: string; programme: string; name: string; summary: string; outline: string; expectations: string;
  startsOn: string; endsOn: string; timezone: string; capacity: number; minAge: number; maxAge?: number | null;
  applicationsOpenAt?: string | null; applicationsCloseAt?: string | null;
  questions: { key: string; label: string; required: boolean; long: boolean }[];
  facilitatorIds: string[];
  rules: { minAttendancePercent: number; lateCountsAsPresent: boolean; projectRequired: boolean; weights: { attendance: number; tasks: number; project: number } };
  fee: { amount: number; currency: string; daysToPay: number; waiversOffered: boolean; terms: string };
  communityEnabled: boolean; status: string;
};

export const BLANK: Cohort = {
  slug: "", programme: "", name: "", summary: "", outline: "", expectations: "", startsOn: "", endsOn: "", timezone: "Africa/Lagos",
  capacity: 30, minAge: 13, maxAge: null, applicationsOpenAt: null, applicationsCloseAt: null, questions: [], facilitatorIds: [],
  rules: { minAttendancePercent: 75, lateCountsAsPresent: true, projectRequired: true, weights: { attendance: 40, tasks: 30, project: 30 } },
  fee: { amount: 0, currency: "NGN", daysToPay: 7, waiversOffered: true, terms: "" }, communityEnabled: false, status: "draft",
};

const dateOnly = (d: string) => (d ? d.slice(0, 10) : "");

export default function CohortForm({ initial, facilitators, onSaved }: { initial: Cohort; facilitators: { id: string; name: string }[]; onSaved: (id: string) => void }) {
  const [questions, setQuestions] = useState(initial.questions);
  const { run, problem, busy } = useAction();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim();
    const n = (k: string) => Number(f.get(k));
    const on = (k: string) => f.get(k) === "on";
    const body = {
      slug: s("slug"), programme: s("programme"), name: s("name"), summary: s("summary"), outline: s("outline"), expectations: s("expectations"),
      startsOn: s("startsOn"), endsOn: s("endsOn"), timezone: s("timezone") || "Africa/Lagos", capacity: n("capacity"), minAge: n("minAge"),
      maxAge: s("maxAge") ? n("maxAge") : null, applicationsOpenAt: toIso(s("openAt")), applicationsCloseAt: toIso(s("closeAt")),
      questions: questions.filter((q) => q.label.trim()).map((q, i) => ({ ...q, key: q.key || `q${i + 1}` })),
      facilitatorIds: f.getAll("facilitatorIds"),
      rules: { minAttendancePercent: n("minAttendance"), lateCountsAsPresent: on("lateOk"), projectRequired: on("projectRequired"), weights: { attendance: n("wAttendance"), tasks: n("wTasks"), project: n("wProject") } },
      // Typed in naira (or the chosen currency); stored in the smallest unit.
      fee: { amount: Math.round(Number(f.get("fee") || 0) * 100), currency: s("currency"), daysToPay: n("daysToPay"), waiversOffered: on("waivers"), terms: s("terms") },
      communityEnabled: on("community"), status: s("status"),
    };
    run<{ cohort: { id: string } }>(initial.id ? `/manage/cohorts/${initial.id}` : "/manage/cohorts", initial.id ? "PUT" : "POST", body).then((r) => r && onSaved(r.cohort.id));
  }

  const c = initial;
  return (
    <form onSubmit={submit} className="grid gap-6">
      <section className="panel grid gap-4 sm:grid-cols-2">
        <h2 className="text-xl sm:col-span-2">About the cohort</h2>
        <Field label="Programme" name="programme" defaultValue={c.programme} placeholder="Vibe Coding" required />
        <Field label="Cohort name" name="name" defaultValue={c.name} placeholder="Vibe Coding, Cohort 3" required />
        <Field label="Web address (lowercase, dashes)" name="slug" defaultValue={c.slug} pattern="[a-z0-9\-]{3,60}" required />
        <label className="text-sm font-semibold text-plum">Status<select name="status" className="field" defaultValue={c.status}><option value="draft">Draft (hidden)</option><option value="open">Open for applications</option><option value="running">Running</option><option value="closed">Closed</option></select></label>
        <label className="text-sm font-semibold text-plum sm:col-span-2">Short summary (shown publicly)<textarea name="summary" className="field min-h-20" defaultValue={c.summary} maxLength={600} /></label>
        <label className="text-sm font-semibold text-plum sm:col-span-2">Outline (what learners will learn)<textarea name="outline" className="field min-h-28" defaultValue={c.outline} /></label>
        <label className="text-sm font-semibold text-plum sm:col-span-2">What is expected of learners<textarea name="expectations" className="field min-h-24" defaultValue={c.expectations} /></label>
      </section>

      <section className="panel grid gap-4 sm:grid-cols-3">
        <h2 className="text-xl sm:col-span-3">Dates, places and ages</h2>
        <Field label="Starts" name="startsOn" type="date" defaultValue={dateOnly(c.startsOn)} required />
        <Field label="Ends" name="endsOn" type="date" defaultValue={dateOnly(c.endsOn)} required />
        <Field label="Time zone" name="timezone" defaultValue={c.timezone} />
        <Field label="Applications open" name="openAt" type="datetime-local" defaultValue={toLocal(c.applicationsOpenAt)} />
        <Field label="Applications close" name="closeAt" type="datetime-local" defaultValue={toLocal(c.applicationsCloseAt)} />
        <Field label="Places" name="capacity" type="number" min={1} defaultValue={c.capacity} required />
        <Field label="Minimum age at start" name="minAge" type="number" min={10} defaultValue={c.minAge} required />
        <Field label="Maximum age (optional)" name="maxAge" type="number" min={10} defaultValue={c.maxAge ?? ""} />
      </section>

      <section className="panel grid gap-3">
        <h2 className="text-xl">Application questions</h2>
        <p className="text-sm">Name, date of birth, contact details and a guardian for under-18s are always asked.</p>
        {questions.map((q, i) => (
          <div key={i} className="flex flex-wrap items-center gap-3">
            <input className="field mt-0 min-w-64 flex-1" aria-label={`Question ${i + 1}`} value={q.label} onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
            <label className="flex gap-2 text-sm"><input type="checkbox" checked={q.required} onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, required: e.target.checked } : x)))} />Required</label>
            <label className="flex gap-2 text-sm"><input type="checkbox" checked={q.long} onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, long: e.target.checked } : x)))} />Long answer</label>
            <button type="button" className="link" onClick={() => setQuestions(questions.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
        <button type="button" className="link justify-self-start" onClick={() => setQuestions([...questions, { key: "", label: "", required: true, long: false }])}>Add a question</button>
      </section>

      <section className="panel grid gap-4 sm:grid-cols-3">
        <h2 className="text-xl sm:col-span-3">Acceptance fee</h2>
        <Field label="Amount (0 for no fee)" name="fee" type="number" min={0} step="0.01" defaultValue={c.fee.amount / 100} />
        <label className="text-sm font-semibold text-plum">Currency<select name="currency" className="field" defaultValue={c.fee.currency}>{["NGN", "USD", "GHS", "KES", "ZAR"].map((x) => <option key={x}>{x}</option>)}</select></label>
        <Field label="Days to pay after an offer" name="daysToPay" type="number" min={1} max={60} defaultValue={c.fee.daysToPay} />
        <label className="flex gap-2 text-sm sm:col-span-3"><input type="checkbox" name="waivers" defaultChecked={c.fee.waiversOffered} />Applicants may ask for a fee waiver</label>
        <label className="text-sm font-semibold text-plum sm:col-span-3">Fee terms (refunds, what the fee covers)<textarea name="terms" className="field min-h-20" defaultValue={c.fee.terms} /></label>
      </section>

      <section className="panel grid gap-4 sm:grid-cols-3">
        <h2 className="text-xl sm:col-span-3">Completion rules</h2>
        <Field label="Minimum attendance %" name="minAttendance" type="number" min={0} max={100} defaultValue={c.rules.minAttendancePercent} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="lateOk" defaultChecked={c.rules.lateCountsAsPresent} />Late counts as present</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="projectRequired" defaultChecked={c.rules.projectRequired} />A final project is required</label>
        <p className="text-sm sm:col-span-3">Progress weights (must add up to 100):</p>
        <Field label="Attendance" name="wAttendance" type="number" min={0} max={100} defaultValue={c.rules.weights.attendance} />
        <Field label="Tasks" name="wTasks" type="number" min={0} max={100} defaultValue={c.rules.weights.tasks} />
        <Field label="Project" name="wProject" type="number" min={0} max={100} defaultValue={c.rules.weights.project} />
      </section>

      <section className="panel grid gap-3">
        <h2 className="text-xl">Facilitators</h2>
        {facilitators.length === 0 ? <p className="text-sm">No one has the Facilitator role yet. An administrator can give it under Accounts.</p> : (
          <div className="flex flex-wrap gap-4">{facilitators.map((p) => <label key={p.id} className="flex gap-2"><input type="checkbox" name="facilitatorIds" value={p.id} defaultChecked={c.facilitatorIds.includes(p.id)} />{p.name}</label>)}</div>
        )}
        <label className="flex gap-2 text-sm"><input type="checkbox" name="community" defaultChecked={c.communityEnabled} />Community space switched on (needs the safeguarding lead&apos;s agreement)</label>
      </section>

      {problem && <Notice tone="error">{problem}</Notice>}
      <button className="btn justify-self-start" disabled={busy}>{initial.id ? "Save changes" : "Create cohort"}</button>
    </form>
  );
}
