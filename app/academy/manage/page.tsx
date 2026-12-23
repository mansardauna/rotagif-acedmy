"use client";
import { to } from "@/lib/lms/nav";
import Link from "@/components/lms/Link";
import { useState } from "react";
import { useApi } from "@/lib/lms/api";
import { useAction } from "@/lib/lms/studio";
import { Loading, Notice } from "@/components/lms/ui";
import CourseFields, { readCourse } from "@/components/lms/CourseFields";
import PageHead from "@/components/lms/PageHead";
import { useViewer } from "@/components/lms/Shell";

type Row = { id: string; title: string; published: boolean; minAge: number; maxAge: number | null; instructor: string | null; learners: number | null; lessons: number; liveLessons: number; unreleased: number };

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export default function ManageCourses() {
  const { data, error } = useApi<{ canCreate: boolean; courses: Row[] }>("/author/courses");
  const [adding, setAdding] = useState(false);
  const { run, problem, busy } = useAction();
  const roles = useViewer()?.roles ?? [];
  const [title, note] = roles.includes("admin") ? ["All courses", "Every course on the platform."]
    : roles.includes("publisher") ? ["Review and release", "Check what instructors have written, then release it to learners."]
    : ["My courses", "Write your courses. A Course Approver releases them to learners."];
  if (!data) return <Loading error={error} />;

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const course = readCourse(e.currentTarget);
    const made = await run<{ id: string }>("/author/courses", "POST", { ...course, slug: slugify(course.title) });
    if (made) location.assign(to(`/manage/courses/${made.id}`));
  }

  return (
    <>
      <PageHead title={title} note={note}>
        {data.canCreate && <button className="btn" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>{adding ? "Close" : "New course +"}</button>}
      </PageHead>
      <div className="page grid gap-5">
        {adding && (
          <form onSubmit={create} className="panel grid max-w-2xl gap-4">
            <h2 className="text-lg font-semibold">New course</h2>
            {problem && <Notice tone="error">{problem}</Notice>}
            <CourseFields />
            <button className="btn justify-self-start" disabled={busy}>Create course →</button>
          </form>
        )}
        {!data.courses.length ? <p className="panel">{data.canCreate ? "You have no courses yet. Create your first one." : "There are no courses to approve yet."}</p> : (
          <div className="panel overflow-x-auto !p-0">
            <table className="w-full text-left">
              <thead className="border-b border-line text-xs uppercase tracking-wider">
                <tr><th className="p-4">Course</th><th className="p-4 max-lg:hidden">Ages</th><th className="p-4 max-md:hidden">Instructor</th><th className="p-4 max-sm:hidden">Lessons released</th><th className="p-4 max-sm:hidden">Waiting for release</th><th className="p-4">Learners</th><th className="p-4">Status</th></tr>
              </thead>
              <tbody>
                {data.courses.map((c) => (
                  <tr key={c.id} className="border-b border-line last:border-0 hover:bg-pale/30">
                    <td className="p-4"><Link href={`/manage/courses/${c.id}`} className="font-semibold text-plum hover:text-brand-dark">{c.title}</Link></td>
                    <td className="p-4 max-lg:hidden">{c.minAge}{c.maxAge ? `–${c.maxAge}` : "+"}</td>
                    <td className="p-4 max-md:hidden">{c.instructor ?? "Not assigned"}</td>
                    <td className="p-4 max-sm:hidden">{c.liveLessons} of {c.lessons}</td>
                    <td className="p-4 max-sm:hidden">{c.unreleased || "None"}</td>
                    <td className="p-4">{c.learners === null ? <span aria-label="Not available to you">–</span> : <Link href={`/manage/courses/${c.id}/learners`} className="link" aria-label={`Learner progress for ${c.title}: ${c.learners} enrolled`}>{c.learners}</Link>}</td>
                    <td className="p-4"><span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${c.published ? "bg-brand text-white" : "bg-plum/10 text-plum"}`}>{c.published ? "Visible" : "Hidden"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
