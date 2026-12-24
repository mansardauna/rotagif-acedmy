"use client";
import { useState } from "react";
import { useAction } from "@/lib/lms/studio";
import { Field, Notice } from "./ui";

export default function GrantAttempts({ path, onDone }: { path: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const { run, problem, busy } = useAction();
  if (!open) return <button type="button" className="btn justify-self-start" onClick={() => setOpen(true)}>Give more attempts</button>;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (await run(path, "POST", { extra: Number(form.get("extra")), reason: form.get("reason") })) { setOpen(false); onDone(); }
  }

  return (
    <form onSubmit={submit} className="card grid gap-3">
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="w-40"><Field label="Extra attempts" name="extra" type="number" min={1} max={5} defaultValue={1} required /></div>
      <Field label="Reason (kept on the record)" name="reason" minLength={3} maxLength={500} required autoFocus />
      <div className="flex flex-wrap gap-3">
        <button className="btn" disabled={busy}>Confirm</button>
        <button type="button" className="btn-quiet" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
