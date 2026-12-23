import type { Task } from "@/lib/lms/studio";

export default function AssignmentEditor({ task, onChange }: { task: Task | null; onChange: (task: Task | null) => void }) {
  if (!task) {
    return <button type="button" className="btn-quiet justify-self-start" onClick={() => onChange({ instructions: "", allowText: true, allowFile: false })}>Add an assignment to this lesson +</button>;
  }
  const box = (label: string, key: "allowText" | "allowFile") => (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" className="size-6 accent-[#d62d88]" checked={task[key]} onChange={(e) => onChange({ ...task, [key]: e.target.checked })} />{label}
    </label>
  );
  return (
    <fieldset className="grid gap-3">
      <legend className="kicker">Assignment</legend>
      <label className="block text-sm font-semibold text-plum">What the learner should do and hand in
        <textarea className="field" rows={5} maxLength={5000} value={task.instructions} onChange={(e) => onChange({ ...task, instructions: e.target.value })} />
      </label>
      {box("Learners can write an answer", "allowText")}
      {box("Learners can attach a file (PDF, JPG or PNG, up to 5 MB)", "allowFile")}
      <p className="text-sm">The lesson completes only when you accept the work.</p>
      <button type="button" className="link justify-self-start" onClick={() => confirm("Remove the assignment from this draft?") && onChange(null)}>Remove assignment</button>
    </fieldset>
  );
}
