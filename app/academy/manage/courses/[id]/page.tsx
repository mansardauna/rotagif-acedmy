"use client";
import { to } from "@/lib/lms/nav";
import Link from "@/components/lms/Link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useApi } from "@/lib/lms/api";
import { useAction } from "@/lib/lms/studio";
import { Field, Loading, Notice } from "@/components/lms/ui";
import CourseFields, { readCourse } from "@/components/lms/CourseFields";
import StatusTag from "@/components/lms/StatusTag";
import InstructorPicker from "@/components/lms/InstructorPicker";
import PageHead from "@/components/lms/PageHead";

type Data = {
  course: { id: string; slug: string; title: string; summary: string; minAge: number; maxAge: number | null; sequential: boolean; published: boolean };
  instructor: { id: string; name: string } | null;
  can: { write: boolean; release: boolean; details: boolean; assign: boolean };
  modules: { id: string; title: string; lessons: { id: string; title: string; version: number; unpublishedChanges: boolean }[] }[];
};

// Rename or delete a module. Names are not versioned, so once the course is live only a Course Approver does this.
function ModuleTitle({ id, title, empty, allowed, busy, change }: { id: string; title: string; empty: boolean; allowed: boolean; busy: boolean; change: (path: string, method: string, body?: unknown) => Promise<unknown> }) {
  const [editing, setEditing] = useState(false);
  if (!editing) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {allowed && <button type="button" className="link text-sm" onClick={() => setEditing(true)}>Rename or delete<span className="sr-only"> {title}</span></button>}
      </div>
    );
  }
  return (
    <form className="flex flex-wrap items-end gap-3 border-b border-line pb-3" onSubmit={async (e) => { e.preventDefault(); if (await change(`/author/modules/${id}`, "PATCH", { title: new FormData(e.currentTarget).get("title") })) setEditing(false); }}>
      <div className="min-w-56 flex-1"><Field label="Module name" name="title" defaultValue={title} required minLength={2} maxLength={150} /></div>
      <button className="btn" disabled={busy}>Save name</button>
      <button type="button" className="btn-quiet" onClick={() => setEditing(false)}>Cancel</button>
      {empty
        ? <button type="button" className="link" disabled={busy} onClick={async () => { if (confirm(`Delete the module "${title}"?`) && (await change(`/author/modules/${id}`, "DELETE"))) setEditing(false); }}>Delete this module</button>
        : <p className="basis-full text-sm">A module that holds lessons cannot be deleted. Archived lessons count, so their learners&apos; records stay whole.</p>}
    </form>
  );
}

export default function ManageCourse() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<Data>(`/author/courses/${id}`);
  const { run, problem, busy } = useAction();
  if (!data) return <Loading error={error} />;
  const { course, modules, instructor, can } = data;
  const released = modules.some((m) => m.lessons.some((l) => l.version > 0));

  const change = async (path: string, method: string, body?: unknown) => { const ok = await run(path, method, body); if (ok) reload(); return ok; };

  const addModule = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    change(`/author/courses/${id}/modules`, "POST", { title: new FormData(form).get("title") }).then((ok) => ok && form.reset());
  };

  async function addLesson(e: React.FormEvent<HTMLFormElement>, moduleId: string) {
    e.preventDefault();
    const made = await run<{ id: string }>(`/author/modules/${moduleId}/lessons`, "POST", { content: { title: new FormData(e.currentTarget).get("title") } });
    if (made) location.assign(to(`/manage/lessons/${made.id}`));
  }

  return (
    <>
      <PageHead title={course.title} crumbs={[{ href: "/manage", label: "Manage courses" }]} note={`${course.published ? "Learners can see this course." : "Hidden from learners."} Instructor: ${instructor?.name ?? "not assigned"}.${can.release || (course.published && can.assign && can.details) ? "" : " A Course Approver decides when learners can see it."}`}>
        <div className="flex flex-wrap items-center gap-3">
        {can.write && <Link href={`/manage/courses/${id}/learners`} className="btn-quiet">Learner progress</Link>}
        {can.release || (course.published && can.assign && can.details) ? (
          <button className="btn" disabled={busy || (!course.published && !released)} onClick={() => change(`/author/courses/${id}/publish`, "POST", { published: !course.published })}>
            {course.published ? "Hide course" : "Release course to learners →"}
          </button>
        ) : null}
        </div>
      </PageHead>

      <div className="page grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          {problem && <div className="mb-6"><Notice tone="error">{problem}</Notice></div>}
          {modules.map((m) => (
            <section key={m.id} className="panel mb-5">
              <ModuleTitle id={m.id} title={m.title} empty={!m.lessons.length} allowed={can.details} busy={busy} change={change} />
              <ol className="route">
                {m.lessons.map((l, i) => (
                  <li key={l.id} className="stop">
                    <span className="knot" data-state={l.version ? "done" : "locked"} aria-hidden="true">{i + 1}</span>
                    <span className="min-w-0">
                      <Link href={`/manage/lessons/${l.id}`} className="block break-words font-semibold text-plum hover:text-brand-dark">{l.title}</Link>
                      <StatusTag version={l.version} changed={l.unpublishedChanges} />
                    </span>
                    <span className={`flex gap-1 ${can.write || can.details ? "" : "invisible"}`}>
                      {(["up", "down"] as const).map((direction) => (
                        <button key={direction} className="size-10 rounded-lg border border-line font-semibold text-plum hover:border-brand disabled:opacity-30" aria-label={`Move ${l.title} ${direction}`}
                          disabled={busy || (direction === "up" ? i === 0 : i === m.lessons.length - 1)} onClick={() => change(`/author/lessons/${l.id}/move`, "POST", { direction })}>
                          {direction === "up" ? "↑" : "↓"}
                        </button>
                      ))}
                    </span>
                  </li>
                ))}
              </ol>
              {can.write && <form onSubmit={(e) => addLesson(e, m.id)} className="mt-4 flex flex-wrap items-end gap-3">
                <div className="min-w-56 flex-1"><Field label="New lesson title" name="title" required /></div>
                <button className="btn" disabled={busy}>Add lesson +</button>
              </form>}
            </section>
          ))}
          {!modules.length && !can.write && <p className="panel">The instructor has not added anything yet.</p>}
          {can.write && <form onSubmit={addModule} className="card flex flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1"><Field label={modules.length ? "Another module" : "Start with a module"} name="title" required /></div>
            <button className="btn" disabled={busy}>Add module +</button>
          </form>}
        </div>

        <div className="grid content-start gap-5">
        {can.assign && <InstructorPicker courseId={id} current={instructor?.id ?? ""} onSaved={reload} />}
        <form key={course.title + course.summary + course.sequential} className="panel grid content-start gap-4" onSubmit={(e) => { e.preventDefault(); change(`/author/courses/${id}`, "PATCH", readCourse(e.currentTarget)); }}>
          <h2 className="text-lg font-semibold">Course details</h2>
          <fieldset disabled={!can.details} className="grid gap-4"><CourseFields value={course} /></fieldset>
          {can.details ? <button className="btn justify-self-start" disabled={busy}>Save details</button> : <p className="text-sm">{course.published ? "This course is live, so a Course Approver has to change these." : "Only the instructor can change these."}</p>}
        </form>
        </div>
      </div>
    </>
  );
}
