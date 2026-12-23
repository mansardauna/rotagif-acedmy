"use client";
import Link from "@/components/lms/Link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/lms/api";
import { flushProgress, saveProgress } from "@/lib/lms/progress";
import { Loading, Notice } from "@/components/lms/ui";
import Video from "@/components/lms/Video";
import LessonMaterial from "@/components/lms/LessonMaterial";
import Quiz, { type QuizData } from "@/components/lms/Quiz";
import Assignment, { type Submission } from "@/components/lms/Assignment";
import type { Task } from "@/lib/lms/studio";
import PageHead from "@/components/lms/PageHead";
import Outline, { type OutlineLesson } from "@/components/lms/Outline";

type Lesson = {
  courseSlug: string; courseTitle: string; nextLessonId: string | null;
  content: { title: string; youtubeId: string | null; text: string; transcript: string; resources: { title: string; url: string }[]; quiz: QuizData | null; assignment?: Task | null };
  submissions: Submission[];
  progress: { positionSeconds: number; contentViewed: boolean; quizPassed: boolean; assignmentPassed: boolean; completed: boolean; attemptsUsed: number };
};

function CourseContent({ slug, currentId }: { slug: string; currentId: string }) {
  const { data } = useApi<{ lessons: OutlineLesson[] }>(`/courses/${slug}`);
  return (
    <aside className="panel content-start xl:sticky xl:top-5" aria-labelledby="content">
      <h2 id="content" className="mb-4 font-sans text-base !font-semibold">Course content</h2>
      {data ? <Outline lessons={data.lessons} currentId={currentId} /> : <p role="status">Loading…</p>}
    </aside>
  );
}

export default function LessonPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<Lesson>(`/learn/lessons/${id}`);
  const [userId, setUserId] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    api<{ user: { id: string } }>("/auth/me").then((r) => setUserId(r.user.id)).catch(() => {});
  }, []);
  useEffect(() => {
    if (!userId) return;
    const retry = () => { flushProgress(userId).then(reload); setNote(""); };
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [userId, reload]);

  if (!data) return <Loading error={error} />;
  const { content, progress } = data;

  async function finished() {
    try {
      const r = await saveProgress(userId, id, { contentViewed: true });
      if (r.saved) { setNote(""); reload(); }
      else setNote("No connection. Your progress is saved on this device and will be sent when you are back online.");
    } catch (e) { setNote((e as Error).message); }
  }

  return (
    <>
      <PageHead title={content.title} crumbs={[{ href: "/dashboard", label: "Dashboard" }, { href: `/courses/${data.courseSlug}`, label: data.courseTitle }]} />
      <div className="page grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <article className="panel grid min-w-0 gap-6">
          {content.youtubeId && userId && (
            <Video youtubeId={content.youtubeId} start={progress.positionSeconds} onPosition={(s) => saveProgress(userId, id, { positionSeconds: s }).catch(() => {})} />
          )}
          <LessonMaterial content={content} />
          {note && <Notice>{note}</Notice>}
          {progress.contentViewed ? <Notice>You have finished the lesson material.</Notice> : <button className="btn justify-self-start" onClick={finished} disabled={!userId}>I have finished this lesson</button>}
          {content.quiz && <Quiz lessonId={id} quiz={content.quiz} passed={progress.quizPassed} attemptsUsed={progress.attemptsUsed} onDone={reload} />}
          {content.assignment && <Assignment key={data.submissions.length} lessonId={id} task={content.assignment} submissions={data.submissions} accepted={progress.assignmentPassed} onDone={reload} />}
          {progress.completed && (
            <div className="banner flex flex-wrap items-center justify-between gap-4 rounded-xl p-5 text-white">
              <p className="font-display text-xl !text-white">Lesson complete ✓</p>
              {data.nextLessonId ? <Link href={`/lessons/${data.nextLessonId}`} className="btn !bg-white !text-plum hover:!bg-blush">Next lesson →</Link> : <Link href="/dashboard" className="btn !bg-white !text-plum hover:!bg-blush">Back to dashboard</Link>}
            </div>
          )}
        </article>
        <CourseContent key={`${id}:${progress.completed}`} slug={data.courseSlug} currentId={id} />
      </div>
    </>
  );
}
