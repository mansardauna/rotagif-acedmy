// Writing and releasing courses, an instructor's view of their learners, and marking handed-in work
// (routes/author.js, routes/progress.js and routes/submissions.js).
import { HttpError, newId, now, reply, type createRouter } from "../core";
import { audit, bad, db, fullName, has, oid, requireRole, text, userById, type Course, type Lesson, type User } from "./db";
import { lessonContent, progressRow, publishedLessons, settleCompletion, versionOf } from "./learning";
import { fileStandIn } from "./learn";
import { videoApproved } from "./register";

type Router = ReturnType<typeof createRouter>;

const NOT_YOURS = "Only the instructor of this course can change it";
const OWN_COURSE = "Someone else has to approve a course you teach";
const STALE = "Someone else saved this lesson since you opened it. Copy your changes, then reload.";

const teaches = (u: User, c: Pick<Course, "instructorId">) => Boolean(c.instructorId) && c.instructorId === u.id;
export const canWrite = (u: User, c: Pick<Course, "instructorId">) => has(u, "admin") || (has(u, "author") && teaches(u, c));
const canRelease = (u: User, c: Course) => has(u, "publisher") && !teaches(u, c);
const sees = (u: User, c: Course) => has(u, "admin") || has(u, "publisher") || teaches(u, c);
const allow = (ok: boolean, message: string) => { if (!ok) throw new HttpError(403, message); };
const canView = () => requireRole("author", "publisher", "admin");

const lessonRow = (l: Lesson) => ({
  id: l.id, moduleId: l.moduleId, title: l.draft.title, version: l.publishedVersion,
  unpublishedChanges: l.publishedVersion > 0 && (l.draftRevision || 0) !== (l.publishedRevision || 0),
});
const byOrder = <T extends { order: number; createdAt: string }>(a: T, b: T) => a.order - b.order || a.createdAt.localeCompare(b.createdAt);

export function findCourse(u: User, id: string) {
  const course = db().courses.find((c) => c.id === oid(id, "Course not found"));
  if (!course || !sees(u, course)) throw new HttpError(404, "Course not found");
  return course;
}
function findLesson(u: User, id: string) {
  const lesson = db().lessons.find((l) => l.id === oid(id, "Lesson not found") && !l.archived);
  const course = lesson && db().courses.find((c) => c.id === lesson.courseId);
  if (!lesson || !course || !sees(u, course)) throw new HttpError(404, "Lesson not found");
  return { lesson, course };
}
function findModule(id: string) {
  const mod = db().modules.find((m) => m.id === oid(id, "Module not found"));
  if (!mod) throw new HttpError(404, "Module not found");
  return mod;
}
function allowChange(u: User, course: Course, live: boolean) {
  if (live) allow(has(u, "publisher"), "This is already live, so a Course Approver has to change it");
  else allow(canWrite(u, course), NOT_YOURS);
}

function courseBody(body: Record<string, unknown>, withSlug: boolean) {
  const out: Partial<Course> = {};
  if (withSlug) {
    if (typeof body.slug !== "string" || !/^[a-z0-9-]{2,60}$/.test(body.slug)) bad("Web address: small letters, numbers and dashes");
    out.slug = body.slug as string;
  }
  out.title = text(body.title, "Give the course a name", 2, 150);
  out.summary = typeof body.summary === "string" ? body.summary.slice(0, 1000) : "";
  const age = (v: unknown) => Number.isInteger(v) && (v as number) >= 10 && (v as number) <= 100;
  if (!age(body.minAge)) bad("The youngest age must be between 10 and 100");
  out.minAge = body.minAge as number;
  if (body.maxAge != null && !age(body.maxAge)) bad("The oldest age must be between 10 and 100");
  out.maxAge = (body.maxAge as number | null | undefined) ?? null;
  if (out.maxAge != null && out.maxAge < out.minAge) bad("The oldest age cannot be below the youngest");
  if (typeof body.sequential === "boolean") out.sequential = body.sequential;
  return out;
}

function revisionOf(v: unknown) {
  if (!Number.isInteger(v) || (v as number) < 0) bad("Reload the page and try again");
  return v as number;
}

// ---- What an instructor sees of their learners (routes/progress.js) ---------------------------------------------
const latest = (...dates: (string | null | undefined)[]) => (dates.filter(Boolean) as string[]).sort((a, b) => b.localeCompare(a))[0] || null;

function records(course: Course, onlyUser?: string) {
  const d = db();
  const items = publishedLessons(course.id);
  const enrolments = d.enrolments.filter((e) => e.courseId === course.id && (!onlyUser || e.userId === onlyUser));
  const key = (u: string, l: string) => `${u}:${l}`;
  const group = <T,>(list: T[], k: (x: T) => string) => {
    const m = new Map<string, T[]>();
    for (const x of list) { const id = k(x); if (!m.has(id)) m.set(id, []); m.get(id)!.push(x); }
    return m;
  };
  const progressBy = new Map(d.progress.filter((p) => p.courseId === course.id).map((p) => [key(p.userId, p.lessonId), p]));
  const attemptsBy = group([...d.attempts].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), (a) => key(a.userId, a.lessonId));
  const grantsBy = group(d.grants, (g) => key(g.userId, g.lessonId));
  const workBy = group([...d.submissions].sort((a, b) => a.number - b.number), (s) => key(s.userId, s.lessonId));

  const learners = enrolments.flatMap((e) => {
    const user = userById(e.userId);
    if (!user) return [];
    const lessons = items.map((item) => {
      const p = progressBy.get(key(user.id, item.lesson.id));
      const tries = attemptsBy.get(key(user.id, item.lesson.id)) || [];
      const quiz = item.version.content.quiz;
      const used = tries.filter((a) => a.version === item.version.version).length;
      const passed = Boolean(p?.quizPassedAt);
      const given = (grantsBy.get(key(user.id, item.lesson.id)) || []).filter((g) => g.version === item.version.version);
      const limit = quiz ? quiz.maxAttempts + given.reduce((n, g) => n + g.extra, 0) : 0;
      const work = workBy.get(key(user.id, item.lesson.id)) || [];
      const handed = work.at(-1);
      return {
        id: item.lesson.id, title: item.version.content.title, module: item.module.title, completedAt: p?.completedAt || null,
        started: Boolean(p || tries.length || handed), activeAt: latest(p?.updatedAt, tries.at(-1)?.createdAt, handed?.createdAt),
        assignment: item.version.content.assignment || handed ? { status: handed?.status || null, submissionId: handed?.id || null, times: work.length } : null,
        quiz: quiz
          ? {
              passed, passPercent: quiz.passPercent, attemptsUsed: used, maxAttempts: limit,
              grants: given.map((g) => ({ extra: g.extra, reason: g.reason, by: fullName(userById(g.grantedBy)), at: g.createdAt })),
              scores: tries.map((a) => ({ percent: a.scorePercent, at: a.createdAt })),
              outOfAttempts: !passed && !p?.completedAt && used >= limit, version: item.version.version,
            }
          : null,
      };
    });
    const certificate = d.certificates.find((c) => c.courseId === course.id && c.userId === user.id && !c.revokedAt);
    const finished = Boolean(e.completedAt || certificate);
    return [{
      id: user.id, name: `${user.firstName} ${user.lastName}`, active: user.status === "active", joinedAt: e.createdAt,
      lastActiveAt: latest(...lessons.map((l) => l.activeAt)), completed: lessons.filter((l) => l.completedAt).length, total: lessons.length,
      state: finished ? "completed" : lessons.some((l) => l.started) ? "in_progress" : "not_started",
      needsHelp: lessons.some((l) => l.quiz?.outOfAttempts), awaitingFeedback: lessons.some((l) => l.assignment?.status === "submitted"),
      certificateIssuedAt: certificate?.createdAt || null, lessons,
    }];
  });
  return learners;
}

function teachingCourse(u: User, id: string) {
  const course = findCourse(u, id);
  if (!canWrite(u, course)) throw new HttpError(403, "Only the instructor of this course can see its learners");
  return course;
}

// The courses whose learners' work this person may mark.
export const reviewableCourses = (u: User) => db().courses.filter((c) => has(u, "admin") || c.instructorId === u.id);

function findSubmission(u: User, id: string) {
  const submission = db().submissions.find((s) => s.id === oid(id, "Submission not found"));
  const course = submission && db().courses.find((c) => c.id === submission.courseId);
  if (!submission || !course || !canWrite(u, course)) throw new HttpError(404, "Submission not found");
  if (submission.userId === u.id) throw new HttpError(403, "Someone else has to review your own work");
  return { submission, course };
}

export function authorRoutes(r: Router) {
  r.get("/author/courses", () => {
    const u = canView();
    const d = db();
    const everything = has(u, "admin") || has(u, "publisher");
    const courses = d.courses.filter((c) => everything || c.instructorId === u.id).sort((a, b) => a.title.localeCompare(b.title));
    return {
      canCreate: has(u, "author") || has(u, "admin"),
      courses: courses.map((c) => {
        const rows = d.lessons.filter((l) => l.courseId === c.id && !l.archived).map(lessonRow);
        return {
          id: c.id, title: c.title, published: c.published, minAge: c.minAge, maxAge: c.maxAge ?? null, instructor: fullName(userById(c.instructorId)),
          learners: canWrite(u, c) ? d.enrolments.filter((e) => e.courseId === c.id).length : null,
          lessons: rows.length, liveLessons: rows.filter((l) => l.version > 0).length, unreleased: rows.filter((l) => !l.version || l.unpublishedChanges).length,
        };
      }),
    };
  });

  r.get("/author/instructors", () => {
    requireRole("publisher", "admin");
    const people = db().users.filter((u) => u.roles.includes("author") && u.status === "active").sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`));
    return { instructors: people.map((u) => ({ id: u.id, name: fullName(u) })) };
  });

  r.put("/author/courses/:id/instructor", ({ params, body }) => {
    const u = requireRole("publisher", "admin");
    if (typeof body.instructorId !== "string") bad("Choose an active instructor");
    const course = findCourse(u, params.id);
    const person = db().users.find((x) => x.id === body.instructorId && x.roles.includes("author") && x.status === "active");
    if (!person) bad("Choose an active instructor");
    course.instructorId = person!.id;
    audit(u.id, "course.instructor_changed", "Course", course.id, { instructorId: person!.id });
    return { instructorId: person!.id };
  });

  r.get("/author/courses/:id", ({ params }) => {
    const u = canView();
    const course = findCourse(u, params.id);
    const d = db();
    const instructor = userById(course.instructorId);
    const lessons = d.lessons.filter((l) => l.courseId === course.id && !l.archived).sort(byOrder);
    return {
      course: { id: course.id, slug: course.slug, title: course.title, summary: course.summary, minAge: course.minAge, maxAge: course.maxAge ?? null, sequential: course.sequential !== false, published: course.published },
      instructor: instructor ? { id: instructor.id, name: fullName(instructor) } : null,
      can: { write: canWrite(u, course), release: canRelease(u, course), details: course.published ? has(u, "publisher") : canWrite(u, course), assign: has(u, "publisher") || has(u, "admin") },
      modules: d.modules.filter((m) => m.courseId === course.id).sort(byOrder).map((m) => ({ id: m.id, title: m.title, lessons: lessons.filter((l) => l.moduleId === m.id).map(lessonRow) })),
    };
  });

  r.post("/author/courses", ({ body }) => {
    const u = requireRole("author", "admin");
    const fields = courseBody(body, true);
    const d = db();
    if (d.courses.some((c) => c.slug === fields.slug)) throw new HttpError(409, "That web address is already used by another course");
    const course: Course = { id: newId(), slug: fields.slug!, title: fields.title!, summary: fields.summary ?? "", minAge: fields.minAge!, maxAge: fields.maxAge ?? null, sequential: fields.sequential ?? true, published: false, instructorId: has(u, "author") ? u.id : undefined, createdAt: now() };
    d.courses.push(course);
    audit(u.id, "course.created", "Course", course.id);
    return reply(201, { id: course.id });
  });

  r.patch("/author/courses/:id", ({ params, body }) => {
    const u = canView();
    const fields = courseBody(body, false);
    const course = findCourse(u, params.id);
    allowChange(u, course, course.published);
    Object.assign(course, fields);
    audit(u.id, "course.edited", "Course", course.id);
    return { id: course.id };
  });

  r.post("/author/courses/:id/publish", ({ params, body }) => {
    const u = requireRole("publisher");
    if (typeof body.published !== "boolean") bad("Check the form");
    const course = findCourse(u, params.id);
    if (body.published) allow(canRelease(u, course), OWN_COURSE);
    if (body.published && !db().lessons.some((l) => l.courseId === course.id && !l.archived && l.publishedVersion > 0)) bad("Release at least one lesson first");
    course.published = body.published;
    audit(u.id, body.published ? "course.published" : "course.unpublished", "Course", course.id);
    return { published: body.published };
  });

  r.post("/author/courses/:id/modules", ({ params, body }) => {
    const u = canView();
    const title = text(body.title, "Give the module a name", 2, 150);
    const course = findCourse(u, params.id);
    allow(canWrite(u, course), NOT_YOURS);
    const d = db();
    const last = Math.max(0, ...d.modules.filter((m) => m.courseId === course.id).map((m) => m.order));
    const mod = { id: newId(), courseId: course.id, title, order: last + 1, createdAt: now() };
    d.modules.push(mod);
    audit(u.id, "module.created", "CourseModule", mod.id);
    return reply(201, { id: mod.id });
  });

  r.patch("/author/modules/:id", ({ params, body }) => {
    const u = canView();
    const title = text(body.title, "Give the module a name", 2, 150);
    const mod = findModule(params.id);
    const course = findCourse(u, mod.courseId);
    allowChange(u, course, course.published);
    mod.title = title;
    audit(u.id, "module.renamed", "CourseModule", mod.id);
    return { id: mod.id };
  });

  r.delete("/author/modules/:id", ({ params }) => {
    const u = canView();
    const mod = findModule(params.id);
    const course = findCourse(u, mod.courseId);
    allowChange(u, course, course.published);
    const d = db();
    if (d.lessons.some((l) => l.moduleId === mod.id)) throw new HttpError(409, "Only an empty module can be deleted. This one holds, or once held, lessons.");
    d.modules = d.modules.filter((m) => m.id !== mod.id);
    audit(u.id, "module.deleted", "CourseModule", mod.id);
    return { deleted: true };
  });

  r.post("/author/modules/:id/lessons", ({ params, body }) => {
    const u = canView();
    const content = lessonContent(body.content);
    const mod = findModule(params.id);
    allow(canWrite(u, findCourse(u, mod.courseId)), NOT_YOURS);
    const d = db();
    const last = Math.max(0, ...d.lessons.filter((l) => l.moduleId === mod.id).map((l) => l.order));
    const lesson: Lesson = { id: newId(), moduleId: mod.id, courseId: mod.courseId, order: last + 1, draft: content, draftRevision: 1, publishedVersion: 0, publishedRevision: 0, archived: false, createdAt: now() };
    d.lessons.push(lesson);
    audit(u.id, "lesson.created", "Lesson", lesson.id);
    return reply(201, { id: lesson.id });
  });

  r.get("/author/lessons/:id", ({ params }) => {
    const u = canView();
    const { lesson, course } = findLesson(u, params.id);
    const d = db();
    const mod = d.modules.find((m) => m.id === lesson.moduleId);
    const versions = d.versions.filter((v) => v.lessonId === lesson.id).sort((a, b) => b.version - a.version);
    return {
      ...lessonRow(lesson), courseId: lesson.courseId, moduleTitle: mod?.title || "",
      can: { write: canWrite(u, course), release: canRelease(u, course), archive: has(u, "publisher") },
      draft: lesson.draft, revision: lesson.draftRevision || 0,
      versions: versions.map((v) => ({ version: v.version, title: v.content.title, publishedAt: v.createdAt, publishedBy: fullName(userById(v.publishedBy)) ?? "Sample data" })),
    };
  });

  r.put("/author/lessons/:id/draft", ({ params, body }) => {
    const u = canView();
    const revision = revisionOf(body.revision);
    const content = lessonContent(body.content);
    const { lesson, course } = findLesson(u, params.id);
    allow(canWrite(u, course), NOT_YOURS);
    if ((lesson.draftRevision || 0) !== revision) throw new HttpError(409, STALE);
    lesson.draft = content;
    lesson.draftRevision = revision + 1;
    audit(u.id, "lesson.draft_saved", "Lesson", lesson.id);
    return { revision: lesson.draftRevision };
  });

  r.post("/author/lessons/:id/restore", ({ params, body }) => {
    const u = canView();
    const revision = revisionOf(body.revision);
    const { lesson, course } = findLesson(u, params.id);
    allow(canWrite(u, course), NOT_YOURS);
    const old = versionOf(lesson.id, Number(body.version));
    if (!old) throw new HttpError(404, "Version not found");
    if ((lesson.draftRevision || 0) !== revision) throw new HttpError(409, STALE);
    lesson.draft = structuredClone(old.content);
    lesson.draftRevision = revision + 1;
    audit(u.id, "lesson.draft_restored", "Lesson", lesson.id, { version: old.version });
    return { revision: lesson.draftRevision };
  });

  r.post("/author/lessons/:id/publish", ({ params, body }) => {
    const u = requireRole("publisher");
    const revision = revisionOf(body.revision);
    const { lesson, course } = findLesson(u, params.id);
    allow(canRelease(u, course), OWN_COURSE);
    if ((lesson.draftRevision || 0) !== revision) throw new HttpError(409, STALE);
    const content = lessonContent(lesson.draft);
    if (!videoApproved(content.youtubeId)) throw new HttpError(409, "This lesson's video is not approved in the content register. Record it there and have it approved first.");
    const version = lesson.publishedVersion + 1;
    db().versions.push({ lessonId: lesson.id, version, content, publishedBy: u.id, createdAt: now() });
    lesson.publishedVersion = version;
    lesson.publishedRevision = revision;
    audit(u.id, "lesson.published", "Lesson", lesson.id, { version });
    return { version };
  });

  r.post("/author/lessons/:id/move", ({ params, body }) => {
    const u = canView();
    if (!["up", "down"].includes(body.direction)) bad("Check the form");
    const { lesson, course } = findLesson(u, params.id);
    const siblings = db().lessons.filter((l) => l.moduleId === lesson.moduleId && !l.archived).sort(byOrder);
    const from = siblings.findIndex((l) => l.id === lesson.id);
    const to = from + (body.direction === "up" ? -1 : 1);
    if (to < 0 || to >= siblings.length) return { moved: false };
    allowChange(u, course, lesson.publishedVersion > 0 && siblings[to].publishedVersion > 0);
    [siblings[from], siblings[to]] = [siblings[to], siblings[from]];
    siblings.forEach((l, i) => { l.order = i + 1; });
    audit(u.id, "lesson.moved", "Lesson", lesson.id, { direction: body.direction });
    return { moved: true };
  });

  r.post("/author/lessons/:id/archive", ({ params }) => {
    const u = requireRole("publisher");
    const { lesson } = findLesson(u, params.id);
    lesson.archived = true;
    audit(u.id, "lesson.archived", "Lesson", lesson.id);
    return { archived: true };
  });

  // ---- Learners on a course ----------------------------------------------------------------------------------------
  r.get("/author/courses/:courseId/learners", ({ params }) => {
    const u = requireRole("author", "publisher", "admin");
    const course = teachingCourse(u, params.courseId);
    const learners = records(course).sort((a, b) => Number(b.needsHelp) - Number(a.needsHelp) || a.name.localeCompare(b.name));
    audit(u.id, "learners.list_viewed", "Course", course.id);
    return {
      course: { id: course.id, title: course.title },
      summary: {
        enrolled: learners.length, notStarted: learners.filter((l) => l.state === "not_started").length, inProgress: learners.filter((l) => l.state === "in_progress").length,
        completed: learners.filter((l) => l.state === "completed").length, needsHelp: learners.filter((l) => l.needsHelp).length,
      },
      learners: learners.map(({ lessons: _lessons, ...row }) => row), // eslint-disable-line @typescript-eslint/no-unused-vars
    };
  });

  r.get("/author/courses/:courseId/learners/:userId", ({ params }) => {
    const u = requireRole("author", "publisher", "admin");
    const course = teachingCourse(u, params.courseId);
    const [learner] = records(course, oid(params.userId, "Learner not found on this course"));
    if (!learner) throw new HttpError(404, "Learner not found on this course");
    audit(u.id, "learner.record_viewed", "User", learner.id, { courseId: course.id });
    return { course: { id: course.id, title: course.title }, learner };
  });

  r.post("/author/courses/:courseId/learners/:userId/lessons/:lessonId/attempts", ({ params, body }) => {
    const u = requireRole("author", "publisher", "admin");
    const course = teachingCourse(u, params.courseId);
    const extra = Number(body.extra);
    if (!Number.isInteger(extra) || extra < 1) bad("Give at least one attempt");
    if (extra > 5) bad("Give no more than five at a time");
    const reason = text(body.reason, "Say why you are giving more attempts", 3, 500);
    const [learner] = records(course, oid(params.userId));
    const lesson = learner?.lessons.find((l) => l.id === params.lessonId);
    if (!learner || !lesson) throw new HttpError(404, "Learner or lesson not found on this course");
    if (!lesson.quiz?.outOfAttempts) throw new HttpError(409, "This learner still has an attempt, or has already passed");
    db().grants.push({ id: newId(), userId: learner.id, lessonId: lesson.id, version: lesson.quiz.version, afterAttempts: lesson.quiz.attemptsUsed, extra, reason, grantedBy: u.id, createdAt: now() });
    audit(u.id, "quiz.attempts_granted", "User", learner.id, { courseId: course.id, lessonId: lesson.id, extra });
    return reply(201, { granted: extra });
  });

  // ---- Work waiting for an instructor ------------------------------------------------------------------------------
  r.get("/author/submissions", ({ query }) => {
    const u = requireRole("author", "admin");
    const waiting = query.get("show") !== "reviewed";
    const d = db();
    const courses = reviewableCourses(u);
    const titles = new Map(courses.map((c) => [c.id, c.title]));
    const found = d.submissions
      .filter((s) => titles.has(s.courseId) && s.userId !== u.id && (waiting ? s.status === "submitted" : s.status !== "submitted"))
      .sort((a, b) => (waiting ? a.createdAt.localeCompare(b.createdAt) : (b.reviewedAt ?? "").localeCompare(a.reviewedAt ?? "")))
      .slice(0, 200);
    return {
      submissions: found.flatMap((s) => {
        const learner = userById(s.userId);
        const lesson = d.lessons.find((l) => l.id === s.lessonId);
        if (!learner || !lesson || lesson.archived) return [];
        return [{ id: s.id, learner: fullName(learner), course: titles.get(s.courseId), lesson: lesson.draft.title, number: s.number, status: s.status, sentAt: s.createdAt, reviewedAt: s.reviewedAt || null }];
      }),
    };
  });

  r.get("/author/submissions/:id", ({ params }) => {
    const u = requireRole("author", "admin");
    const { submission: s, course } = findSubmission(u, params.id);
    const version = versionOf(s.lessonId, s.version);
    const earlier = db().submissions.filter((x) => x.userId === s.userId && x.lessonId === s.lessonId && x.number < s.number).sort((a, b) => b.number - a.number);
    audit(u.id, "submission.viewed", "Submission", s.id);
    return {
      id: s.id, course: { id: course.id, title: course.title }, learner: fullName(userById(s.userId)), lesson: version?.content.title,
      instructions: version?.content.assignment?.instructions || "", number: s.number, status: s.status, text: s.text,
      file: s.file?.name ? { name: s.file.name, size: s.file.size } : null, feedback: s.feedback || null, sentAt: s.createdAt,
      reviewedAt: s.reviewedAt || null, reviewedBy: fullName(userById(s.reviewedBy)),
      earlier: earlier.map((x) => ({ id: x.id, number: x.number, status: x.status, feedback: x.feedback || null, sentAt: x.createdAt })),
    };
  });

  r.get("/author/submissions/:id/file", ({ params }) => {
    const u = requireRole("author", "admin");
    const { submission } = findSubmission(u, params.id);
    if (!submission.file) throw new HttpError(404, "File not found");
    audit(u.id, "submission.file_downloaded", "Submission", submission.id);
    return fileStandIn(submission);
  });

  r.post("/author/submissions/:id/review", ({ params, body }) => {
    const u = requireRole("author", "admin");
    if (!["accept", "return"].includes(body.decision)) bad("Check the form");
    const feedback = typeof body.feedback === "string" ? body.feedback.trim().slice(0, 4000) : "";
    if (body.decision === "return" && feedback.length < 3) bad("Say what the learner should change");
    const { submission: s, course } = findSubmission(u, params.id);
    if (s.status !== "submitted") throw new HttpError(409, "This work has already been reviewed. Reload to see it.");
    const status = body.decision === "accept" ? "accepted" : "returned";
    Object.assign(s, { status, feedback, reviewedBy: u.id, reviewedAt: now() });
    audit(u.id, `submission.${status}`, "Submission", s.id);
    if (status === "accepted") {
      const p = progressRow(s.userId, course.id, s.lessonId);
      p.assignmentPassedAt = now();
      const lesson = db().lessons.find((l) => l.id === s.lessonId);
      const live = lesson && versionOf(lesson.id, lesson.publishedVersion);
      if (live) settleCompletion(s.userId, s.lessonId, course, live);
    }
    return { status };
  });
}
