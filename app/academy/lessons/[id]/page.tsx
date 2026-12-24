"use client";
import Preloader from "@/components/ui/Preloader";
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
import Icon from "@/components/lms/Icon";
import { downloadLesson, useDataSaver } from "@/lib/lms/dataSaver";

// Data saver: the video waits for a tap instead of loading by itself (a YouTube player alone is about 1 MB).
// YouTube's embedded player cannot be forced to play sound only or a lower quality, so the light options are the
// transcript, audio files the instructor adds, and the downloadable text.
function LightVideo({ onLoad }: { onLoad: () => void }) {
  return (
    <div className="grid aspect-video w-full place-items-center rounded-xl border border-dashed border-brand/40 bg-blush p-6 text-center">
      <div className="grid justify-items-center gap-3">
        <Icon name="play" size={28} />
        <p className="max-w-sm text-sm text-ink/85">Data saver is on, so this video has not loaded. Read the transcript below, or load the video when you are on Wi-Fi.</p>
        <button className="btn-quiet" onClick={onLoad}>Load the video (uses data)</button>
      </div>
    </div>
  );
}

function SaverBar({ on, setOn, onDownload }: { on: boolean; setOn: (v: boolean) => void; onDownload: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3" data-tour="data-saver">
      <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-plum">
        <input type="checkbox" role="switch" checked={on} onChange={(e) => setOn(e.target.checked)} className="peer sr-only" />
        <span aria-hidden="true" className="relative h-6 w-11 rounded-full bg-line transition peer-checked:bg-brand peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
        Data saver
        <span className="font-normal text-ink/70">{on ? "Videos wait until you tap them" : "Videos load with the page"}</span>
      </label>
      <button className="btn-quiet !min-h-9 !px-3.5 !text-[0.82rem]" onClick={onDownload}>Download lesson text</button>
    </div>
  );
}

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
      {data ? <Outline lessons={data.lessons} currentId={currentId} /> : <Preloader label="Loading the lessons" className="!min-h-0 !py-6" />}
    </aside>
  );
}

export default function LessonPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<Lesson>(`/learn/lessons/${id}`);
  const [userId, setUserId] = useState("");
  const [note, setNote] = useState("");
  const [saver, setSaver] = useDataSaver();
  const [videoWanted, setVideoWanted] = useState(false);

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
          <SaverBar on={saver} setOn={setSaver} onDownload={() => downloadLesson({ ...content, course: data.courseTitle })} />
          {content.youtubeId && userId && saver && !videoWanted && <LightVideo onLoad={() => setVideoWanted(true)} />}
          {content.youtubeId && userId && (!saver || videoWanted) && (
            <Video youtubeId={content.youtubeId} start={progress.positionSeconds} onPosition={(s) => saveProgress(userId, id, { positionSeconds: s }).catch(() => {})} />
          )}
          <LessonMaterial content={content} transcriptOpen={saver} />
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
