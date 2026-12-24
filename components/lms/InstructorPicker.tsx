"use client";
import { useApi } from "@/lib/lms/api";
import { useAction } from "@/lib/lms/studio";
import { Notice } from "./ui";

export default function InstructorPicker({ courseId, current, onSaved }: { courseId: string; current: string; onSaved: () => void }) {
  const { data } = useApi<{ instructors: { id: string; name: string }[] }>("/author/instructors");
  const { run, problem, busy } = useAction();
  return (
    <section className="panel grid gap-3">
      <label className="block text-sm font-semibold text-plum">Instructor of this course
        <select className="field" value={current} disabled={busy || !data}
          onChange={async (e) => { if (await run(`/author/courses/${courseId}/instructor`, "PUT", { instructorId: e.target.value })) onSaved(); }}>
          {!current && <option value="">Not assigned</option>}
          {data?.instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
      </label>
      {problem && <Notice tone="error">{problem}</Notice>}
    </section>
  );
}
