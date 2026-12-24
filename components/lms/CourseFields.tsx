import { Field } from "./ui";

export function readCourse(form: HTMLFormElement) {
  const f = new FormData(form);
  return {
    title: String(f.get("title") ?? ""),
    summary: String(f.get("summary") ?? ""),
    minAge: Number(f.get("minAge")),
    maxAge: f.get("maxAge") ? Number(f.get("maxAge")) : null,
    sequential: f.get("sequential") === "on",
  };
}

export default function CourseFields({ value }: { value?: { title: string; summary: string; minAge: number; maxAge: number | null; sequential?: boolean } }) {
  return (
    <>
      <Field label="Course name" name="title" defaultValue={value?.title} required />
      <label className="block text-sm font-semibold text-plum">What learners will get from it
        <textarea className="field" name="summary" rows={3} maxLength={1000} defaultValue={value?.summary} />
      </label>
      <div className="grid grid-cols-2 items-end gap-4">
        <Field label="Youngest age" name="minAge" type="number" min={10} max={100} defaultValue={value?.minAge ?? 10} required />
        <Field label="Oldest age" placeholder="Optional" name="maxAge" type="number" min={10} max={100} defaultValue={value?.maxAge ?? ""} />
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="sequential" className="mt-1 size-6 shrink-0 accent-[#d62d88]" defaultChecked={value?.sequential ?? true} />
        <span><b className="block text-plum">Lessons unlock in order</b>Learners finish each lesson before the next one opens. Untick to let them open any lesson.</span>
      </label>
    </>
  );
}
