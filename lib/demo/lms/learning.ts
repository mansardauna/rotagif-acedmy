// How learning moves on, as in the API's services/learning.js: outlines, locks, completion and certificates.
// Every function takes an optional time so the seed can build a believable history with the same rules.
import { HttpError, newId, now } from "../core";
import { audit, db, type Content, type Course, type Lesson, type Module, type Progress, type Version } from "./db";

export type Item = { lesson: Lesson; module: Module; version: Version };
export type OutlineItem = Item & { progress?: Progress; completed: boolean; locked: boolean };

const byOrder = <T extends { order: number; createdAt: string }>(a: T, b: T) => a.order - b.order || a.createdAt.localeCompare(b.createdAt);

export const versionOf = (lessonId: string, version: number) => db().versions.find((v) => v.lessonId === lessonId && v.version === version);

// Published lessons of a course in teaching order, with the content learners currently see.
export function publishedLessons(courseId: string): Item[] {
  const d = db();
  const modules = d.modules.filter((m) => m.courseId === courseId).sort(byOrder);
  const lessons = d.lessons.filter((l) => l.courseId === courseId && !l.archived && l.publishedVersion > 0).sort(byOrder);
  return modules.flatMap((mod) =>
    lessons.filter((l) => l.moduleId === mod.id).flatMap((lesson) => {
      const version = versionOf(lesson.id, lesson.publishedVersion);
      return version ? [{ lesson, module: mod, version }] : [];
    }),
  );
}

export function courseOutline(userId: string, course: Course): OutlineItem[] {
  const progress = new Map(db().progress.filter((p) => p.userId === userId && p.courseId === course.id).map((p) => [p.lessonId, p]));
  let blocked = false;
  return publishedLessons(course.id).map((item) => {
    const p = progress.get(item.lesson.id);
    const completed = Boolean(p?.completedAt);
    const locked = course.sequential && blocked && !completed;
    if (!completed) blocked = true;
    return { ...item, progress: p, completed, locked };
  });
}

export function markActive(userId: string, courseId: string, at = now()) {
  const day = at.slice(0, 10);
  const list = db().activity;
  if (!list.some((a) => a.userId === userId && a.courseId === courseId && a.day === day)) list.push({ userId, courseId, day });
}

export function attemptLimit(userId: string, lessonId: string, version: number, quiz: NonNullable<Content["quiz"]>) {
  return quiz.maxAttempts + db().grants.filter((g) => g.userId === userId && g.lessonId === lessonId && g.version === version).reduce((n, g) => n + g.extra, 0);
}

export function openLesson(userId: string, lessonId: string) {
  const d = db();
  const lesson = d.lessons.find((l) => l.id === lessonId && !l.archived && l.publishedVersion > 0);
  const course = lesson && d.courses.find((c) => c.id === lesson.courseId && c.published);
  if (!lesson || !course) throw new HttpError(404, "Lesson not found");
  if (!d.enrolments.some((e) => e.userId === userId && e.courseId === course.id)) throw new HttpError(403, "Enrol in this course first");
  const outline = courseOutline(userId, course);
  const index = outline.findIndex((i) => i.lesson.id === lesson.id);
  if (index < 0) throw new HttpError(404, "Lesson not found");
  if (outline[index].locked) throw new HttpError(403, "Finish the earlier lessons first");
  return { course, ...outline[index], nextId: outline[index + 1]?.lesson.id };
}

// The learner's progress row for a lesson, made when first needed.
export function progressRow(userId: string, courseId: string, lessonId: string, at = now()): Progress {
  const list = db().progress;
  let p = list.find((x) => x.userId === userId && x.lessonId === lessonId);
  if (!p) {
    p = { id: newId(), userId, courseId, lessonId, positionSeconds: 0, createdAt: at, updatedAt: at };
    list.push(p);
  }
  return p;
}

// Completion is decided here, from stored evidence, never by the browser.
export function settleCompletion(userId: string, lessonId: string, course: Course, version: Version, at = now()) {
  const p = db().progress.find((x) => x.userId === userId && x.lessonId === lessonId);
  if (!p || p.completedAt) return p;
  if (!p.contentViewedAt || (version.content.quiz && !p.quizPassedAt)) return p;
  if (version.content.assignment && !p.assignmentPassedAt) return p;
  p.completedAt = at;
  p.completedVersion = version.version;
  p.updatedAt = at;
  settleCourse(userId, course, at);
  return p;
}

export const certificateCode = () => newId().slice(0, 16).toUpperCase();

export function settleCourse(userId: string, course: Course, at = now()) {
  const d = db();
  const outline = courseOutline(userId, course);
  if (!outline.length || outline.some((i) => !i.completed)) return;
  const enrolment = d.enrolments.find((e) => e.userId === userId && e.courseId === course.id);
  if (enrolment && !enrolment.completedAt) enrolment.completedAt = at;
  if (d.certificates.some((c) => c.userId === userId && c.courseId === course.id)) return;
  const user = d.users.find((u) => u.id === userId);
  d.certificates.push({ id: newId(), code: certificateCode(), userId, courseId: course.id, courseTitle: course.title, nameOnCertificate: `${user?.firstName} ${user?.lastName}`, createdAt: at });
  audit(userId, "certificate.issued", "Course", course.id, undefined, at);
}

// The lesson fields an instructor writes, checked with the API's messages (routes/author.js lessonContent).
export function lessonContent(input: unknown): Content {
  const c = (input ?? {}) as Record<string, unknown>;
  const fail = (m: string): never => { throw new HttpError(400, m); };
  const title = typeof c.title === "string" ? c.title.trim() : "";
  if (title.length < 2) fail("Give the lesson a title");
  if (title.length > 150) fail("Keep the title under 150 characters");
  const youtubeId = c.youtubeId == null || c.youtubeId === "" ? null : String(c.youtubeId);
  if (youtubeId && !/^[A-Za-z0-9_-]{11}$/.test(youtubeId)) fail("Use the 11-character YouTube video ID");
  const resources = Array.isArray(c.resources) ? c.resources : [];
  for (const r of resources as { title?: string; url?: string }[]) {
    if (!r?.title) fail("Give every link a title");
    if (!/^https:\/\//.test(String(r.url ?? ""))) fail("Links must start with https://");
  }
  let quiz: Content["quiz"] = null;
  if (c.quiz) {
    const q = c.quiz as Record<string, unknown>;
    const questions = Array.isArray(q.questions) ? (q.questions as Record<string, unknown>[]) : [];
    if (!questions.length) fail("Add at least one question");
    quiz = {
      passPercent: Math.min(100, Math.max(1, Math.round(Number(q.passPercent) || 0))) || fail("Set a pass mark"),
      maxAttempts: Math.min(20, Math.max(1, Math.round(Number(q.maxAttempts) || 0))) || fail("Set how many attempts are allowed"),
      questions: questions.map((x) => {
        const prompt = String(x.prompt ?? "").trim();
        if (prompt.length < 3) fail("Every question needs its wording");
        const options = (Array.isArray(x.options) ? x.options : []).map((o) => String(o).trim());
        if (options.length < 2) fail("Give at least two answers");
        if (options.some((o) => !o)) fail("Fill in or remove empty answers");
        const correct = (Array.isArray(x.correct) ? x.correct : []).map(Number);
        if (!correct.length) fail("Tick the correct answer for every question");
        if (correct.some((i) => !(i >= 0 && i < options.length))) fail("A correct answer points to a missing option");
        return { prompt, options, correct };
      }),
    };
  }
  let assignment: Content["assignment"] = null;
  if (c.assignment) {
    const a = c.assignment as Record<string, unknown>;
    const instructions = String(a.instructions ?? "").trim();
    if (instructions.length < 10) fail("Tell learners what to hand in");
    if (!a.allowText && !a.allowFile) fail("Let learners write an answer, attach a file, or both");
    assignment = { instructions, allowText: Boolean(a.allowText), allowFile: Boolean(a.allowFile) };
  }
  return {
    title, youtubeId, text: typeof c.text === "string" ? c.text : "", transcript: typeof c.transcript === "string" ? c.transcript : "",
    resources: resources.map((r) => ({ title: String((r as { title: string }).title), url: String((r as { url: string }).url) })), quiz, assignment,
  };
}
