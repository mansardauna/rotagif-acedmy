"use client";
import Link from "@/components/lms/Link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api, useApi } from "@/lib/lms/api";
import { Loading, Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import CourseArt from "@/components/lms/CourseArt";
import Outline, { type OutlineLesson } from "@/components/lms/Outline";

type Data = {
  course: { title: string; summary: string; minAge: number; maxAge: number | null };
  signedIn: boolean; enrolled: boolean; eligible: boolean | null;
  lessons: OutlineLesson[];
};

export default function Course() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error, reload } = useApi<Data>(`/courses/${slug}`);
  const [problem, setProblem] = useState("");
  if (!data) return <Loading error={error} />;
  const { course, lessons } = data;
  const next = lessons.find((l) => !l.completed && !l.locked);
  return (
    <>
      <PageHead title={course.title} crumbs={[{ href: "/", label: "Catalogue" }]} note={`Ages ${course.minAge}${course.maxAge ? `–${course.maxAge}` : " and over"}`}>
        {next && <Link href={`/lessons/${next.id}`} className="btn">{lessons.some((l) => l.completed) ? "Resume course" : "Start course"} →</Link>}
        {!data.signedIn && <Link href="/login" className="btn">Sign in to join →</Link>}
        {data.signedIn && !data.enrolled && data.eligible && (
          <button className="btn" onClick={() => api(`/courses/${slug}/enrol`, "POST", {}).then(reload).catch((e) => setProblem(e.message))}>Join this course →</button>
        )}
      </PageHead>
      <div className="page grid gap-5 !pt-4">
        <CourseArt seed={slug} className="h-48 rounded-xl border" />
        {problem && <Notice tone="error">{problem}</Notice>}
        {data.signedIn && !data.enrolled && !data.eligible && <Notice>This course is for a different age group.</Notice>}
        <section className="panel"><h2 className="text-lg font-semibold">About this course</h2><p className="mt-2">{course.summary || "No description yet."}</p></section>
        {data.enrolled && (
          <section className="panel" aria-labelledby="content">
            <h2 id="content" className="mb-4 text-lg font-semibold">Course content</h2>
            {lessons.length ? <Outline lessons={lessons} currentId={next?.id} /> : <p>No lessons are released yet.</p>}
          </section>
        )}
      </div>
    </>
  );
}
