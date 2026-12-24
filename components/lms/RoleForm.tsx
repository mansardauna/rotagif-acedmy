"use client";
import { useState } from "react";
import { useAction } from "@/lib/lms/studio";
import { Field, Notice } from "./ui";
import { ROLE_NAMES } from "./Shell";

const STAFF = [
  ["author", "Writes and teaches their own courses, and marks work."],
  ["publisher", "Checks courses and releases them to learners."],
  ["safeguarding", "Reads and handles child protection concerns."],
  ["viewer", "Sees programme totals and downloads summary figures. No names."],
  ["admin", "Manages accounts and can step into any course."],
] as const;

export default function RoleForm({ userId, roles, onSaved }: { userId: string; roles: string[]; onSaved: (note: string) => void }) {
  const [chosen, setChosen] = useState<string[]>(() => STAFF.map(([r]) => r).filter((r) => roles.includes(r)));
  const { run, problem, busy } = useAction();
  const officerChange = chosen.includes("safeguarding") !== roles.includes("safeguarding");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const done = await run<{ officersAlerted: boolean | null }>(`/admin/users/${userId}`, "PATCH", { roles: chosen.length ? chosen : ["learner"], reason: new FormData(form).get("reason") });
    if (!done) return;
    form.reset();
    onSaved(done.officersAlerted === false ? "Role saved, but the other Child Protection Officers could not be emailed. Tell them yourself today." : "Role saved. The person has been signed out and will see the change when they sign in again.");
  }

  return (
    <form onSubmit={save} className="panel grid gap-3">
      <h2 className="text-lg font-semibold">Role</h2>
      {problem && <Notice tone="error">{problem}</Notice>}
      <p className="text-sm">Tick none to make this a learner account.</p>
      {STAFF.map(([role, what]) => (
        <label key={role} className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 size-6 shrink-0 accent-[#d62d88]" checked={chosen.includes(role)} onChange={(e) => setChosen(e.target.checked ? [...chosen, role] : chosen.filter((r) => r !== role))} />
          <span><b className="block text-plum">{ROLE_NAMES[role]}</b><span className="text-sm">{what}</span></span>
        </label>
      ))}
      {officerChange && <Notice>This changes who can read child protection concerns. The other officers will be told.</Notice>}
      <Field label="Reason (kept on the record)" name="reason" minLength={3} maxLength={500} required />
      <button className="btn justify-self-start" disabled={busy}>Save role</button>
    </form>
  );
}
