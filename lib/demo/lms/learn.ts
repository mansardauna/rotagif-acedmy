// The catalogue, a learner's own learning, certificates and achievements (routes/learn.js).
import { download, HttpError, newId, now, reply, type createRouter } from "../core";
import { audit, bad, db, isEligible, me, oid, requireUser, webBase, type Content, type Course, type Submission } from "./db";
import { attemptLimit, courseOutline, markActive, openLesson, progressRow, settleCompletion } from "./learning";

type Router = ReturnType<typeof createRouter>;

const summary = (c: Course) => ({ id: c.id, slug: c.slug, title: c.title, summary: c.summary, minAge: c.minAge, maxAge: c.maxAge ?? null });

function publishedCourse(slug: string) {
  const course = db().courses.find((c) => c.slug === slug && c.published);
  if (!course) throw new HttpError(404, "Course not found");
  return course;
}

const ownSubmission = (s: Submission) => ({
  id: s.id, number: s.number, status: s.status, text: s.text, file: s.file?.name ? { name: s.file.name, size: s.file.size } : null,
  feedback: s.feedback || null, sentAt: s.createdAt, reviewedAt: s.reviewedAt || null,
});

const withoutAnswers = (quiz: Content["quiz"]) =>
  quiz ? { passPercent: quiz.passPercent, maxAttempts: quiz.maxAttempts, questions: quiz.questions.map(({ prompt, options, correct }) => ({ prompt, options, multiple: correct.length > 1 })) } : null;

// The demo keeps only a file's name and size, so a download is a short note standing in for it.
export const fileStandIn = (s: Submission) =>
  download(`${s.file?.name ?? "work"}.txt`, "text/plain", `ROTAGI Academy demo\n\nThis stands in for "${s.file?.name}" (${s.file?.size} bytes), handed in on ${s.createdAt.slice(0, 10)}.\nThe demo keeps only the file's name and size in your browser, not the file itself.\n`);

// ---- Badges and the weekly streak (as in the API) -------------------------------------------------------------------
const DAY_MS = 86400000;
const weekOf = (day: string) => {
  const d = new Date(`${day}T00:00:00Z`);
  return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY_MS).toISOString().slice(0, 10);
};
const STAGES = [
  { id: "ignite", name: "She Ignite", fits: (min: number) => min <= 12 },
  { id: "blossom", name: "She Blossom", fits: (min: number) => min >= 13 && min <= 15 },
  { id: "blaze", name: "She Blaze", fits: (min: number) => min >= 16 && min <= 17 },
  { id: "ascend", name: "She Ascend", fits: (min: number) => min >= 18 },
];
export function streaks(days: string[], today = new Date().toISOString().slice(0, 10)) {
  const weeks = new Set(days.map(weekOf));
  const step = (w: string, n: number) => new Date(new Date(`${w}T00:00:00Z`).getTime() + n * 7 * DAY_MS).toISOString().slice(0, 10);
  const thisWeek = weekOf(today);
  let cursor = weeks.has(thisWeek) ? thisWeek : step(thisWeek, -1);
  let current = 0;
  while (weeks.has(cursor)) { current += 1; cursor = step(cursor, -1); }
  let longest = 0;
  for (const w of [...weeks].sort()) {
    let run = 1;
    let back = step(w, -1);
    while (weeks.has(back)) { run += 1; back = step(back, -1); }
    longest = Math.max(longest, run);
  }
  const recent = Array.from({ length: 8 }, (_, i) => { const w = step(thisWeek, i - 7); return { week: w, active: weeks.has(w) }; });
  return { current, longest, thisWeek: weeks.has(thisWeek), recent };
}

export function learnRoutes(r: Router) {
  r.get("/courses", () => ({ courses: db().courses.filter((c) => c.published).sort((a, b) => a.minAge - b.minAge || a.title.localeCompare(b.title)).map(summary) }));

  r.get("/courses/:slug", ({ params }) => {
    const course = publishedCourse(params.slug);
    const user = me();
    const enrolled = Boolean(user && db().enrolments.some((e) => e.userId === user.id && e.courseId === course.id));
    const lessons = enrolled
      ? courseOutline(user!.id, course).map((i) => ({ id: i.lesson.id, title: i.version.content.title, module: i.module.title, completed: i.completed, locked: i.locked }))
      : [];
    return { course: summary(course), signedIn: Boolean(user), enrolled, eligible: user ? isEligible(user, course) : null, lessons };
  });

  r.post("/courses/:slug/enrol", ({ params }) => {
    const user = requireUser();
    const course = publishedCourse(params.slug);
    if (!isEligible(user, course)) throw new HttpError(403, `This course is for ages ${course.minAge}${course.maxAge ? ` to ${course.maxAge}` : " and over"}, so it does not match your age`);
    const d = db();
    if (d.enrolments.some((e) => e.userId === user.id && e.courseId === course.id)) return { enrolled: true };
    d.enrolments.push({ id: newId(), userId: user.id, courseId: course.id, createdAt: now() });
    audit(user.id, "enrolment.created", "Course", course.id);
    return reply(201, { enrolled: true });
  });

  r.get("/learn/dashboard", () => {
    const user = requireUser();
    const d = db();
    const courses = d.enrolments
      .filter((e) => e.userId === user.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .flatMap((e) => {
        const course = d.courses.find((c) => c.id === e.courseId && c.published);
        if (!course) return [];
        const outline = courseOutline(user.id, course);
        const next = outline.find((i) => !i.completed && !i.locked);
        return [{ ...summary(course), total: outline.length, completed: outline.filter((i) => i.completed).length, nextLesson: next ? { id: next.lesson.id, title: next.version.content.title } : null }];
      });
    const certificates = d.certificates.filter((c) => c.userId === user.id && !c.revokedAt);
    return { courses, certificates: certificates.map((c) => ({ code: c.code, courseTitle: c.courseTitle, issuedAt: c.createdAt })) };
  });

  r.get("/learn/lessons/:id", ({ params }) => {
    const user = requireUser();
    const open = openLesson(user.id, oid(params.id));
    const { content, version } = open.version;
    const d = db();
    const attemptsUsed = d.attempts.filter((a) => a.userId === user.id && a.lessonId === open.lesson.id && a.version === version).length;
    const quiz = withoutAnswers(content.quiz);
    if (quiz && content.quiz) quiz.maxAttempts = attemptLimit(user.id, open.lesson.id, version, content.quiz);
    const submissions = d.submissions.filter((s) => s.userId === user.id && s.lessonId === open.lesson.id).sort((a, b) => a.number - b.number);
    return {
      id: open.lesson.id, courseSlug: open.course.slug, courseTitle: open.course.title, nextLessonId: open.nextId || null,
      content: { ...content, quiz }, submissions: submissions.map(ownSubmission),
      progress: {
        positionSeconds: open.progress?.positionSeconds || 0, contentViewed: Boolean(open.progress?.contentViewedAt), quizPassed: Boolean(open.progress?.quizPassedAt),
        assignmentPassed: Boolean(open.progress?.assignmentPassedAt), completed: open.completed, attemptsUsed,
      },
    };
  });

  r.put("/learn/lessons/:id/progress", ({ params, body }) => {
    const user = requireUser();
    if (body.positionSeconds !== undefined && !(Number.isInteger(body.positionSeconds) && body.positionSeconds >= 0 && body.positionSeconds <= 86400)) bad("Check the form");
    if (body.contentViewed !== undefined && body.contentViewed !== true) bad("Check the form");
    const open = openLesson(user.id, oid(params.id));
    const p = progressRow(user.id, open.course.id, open.lesson.id);
    if (body.positionSeconds !== undefined) p.positionSeconds = body.positionSeconds;
    if (body.contentViewed && !p.contentViewedAt) p.contentViewedAt = now();
    p.updatedAt = now();
    markActive(user.id, open.course.id);
    const progress = settleCompletion(user.id, open.lesson.id, open.course, open.version);
    return { positionSeconds: progress?.positionSeconds ?? 0, completed: Boolean(progress?.completedAt) };
  });

  r.post("/learn/lessons/:id/quiz", ({ params, body }) => {
    const user = requireUser();
    const answers = body.answers as number[][];
    if (!Array.isArray(answers) || answers.some((a) => !Array.isArray(a) || a.some((n) => !Number.isInteger(n) || n < 0))) bad("Check the form");
    const open = openLesson(user.id, oid(params.id));
    const { content, version } = open.version;
    const quiz = content.quiz;
    if (!quiz) throw new HttpError(404, "This lesson has no quiz");
    if (answers.length !== quiz.questions.length || answers.some((a) => !a.length)) bad("Answer every question");
    if (open.progress?.quizPassedAt) throw new HttpError(409, "You have already passed this quiz");
    const d = db();
    const used = d.attempts.filter((a) => a.userId === user.id && a.lessonId === open.lesson.id && a.version === version).length;
    const limit = attemptLimit(user.id, open.lesson.id, version, quiz);
    if (used >= limit) throw new HttpError(409, "No attempts left. Ask your instructor.");
    const right = quiz.questions.filter((q, i) => [...new Set(answers[i])].sort().join() === [...q.correct].sort().join()).length;
    const scorePercent = Math.round((right / quiz.questions.length) * 100);
    const passed = scorePercent >= quiz.passPercent;
    d.attempts.push({ id: newId(), userId: user.id, lessonId: open.lesson.id, version, attempt: used + 1, answers, scorePercent, passed, createdAt: now() });
    if (passed) { const p = progressRow(user.id, open.course.id, open.lesson.id); p.quizPassedAt = now(); p.updatedAt = now(); }
    const progress = settleCompletion(user.id, open.lesson.id, open.course, open.version);
    audit(user.id, "quiz.attempted", "Lesson", open.lesson.id, { scorePercent, passed });
    markActive(user.id, open.course.id);
    return { scorePercent, passed, attemptsLeft: limit - used - 1, completed: Boolean(progress?.completedAt) };
  });

  r.post("/learn/lessons/:id/assignment", ({ params, body }) => {
    const user = requireUser();
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (text.length > 10000) bad("Keep your answer under 10,000 characters");
    const file = body.file as { name?: string; data?: string } | null | undefined;
    const open = openLesson(user.id, oid(params.id));
    const task = open.version.content.assignment;
    if (!task) throw new HttpError(404, "This lesson has no assignment");
    if (text && !task.allowText) bad("This assignment asks for a file");
    if (file && !task.allowFile) bad("This assignment asks for a written answer");
    if (!text && !file) bad("Add your work before sending it");
    const d = db();
    const mine = d.submissions.filter((s) => s.userId === user.id && s.lessonId === open.lesson.id).sort((a, b) => a.number - b.number);
    const last = mine.at(-1);
    if (last?.status === "submitted") throw new HttpError(409, "Your work is already waiting for feedback");
    if (open.progress?.assignmentPassedAt) throw new HttpError(409, "Your work has already been accepted");
    let stored: Submission["file"];
    if (file) {
      // Only the name, type and size are kept: the file itself would not fit in the browser's storage.
      const name = String(file.name ?? "").replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(-100);
      const ext = name.split(".").pop()?.toLowerCase() ?? "";
      const type = ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : ["jpg", "jpeg"].includes(ext) ? "image/jpeg" : "";
      if (!type) bad("Only PDF, JPG and PNG files are accepted");
      const size = Math.floor((String(file.data ?? "").replace(/=+$/, "").length * 3) / 4);
      if (!size) bad("That file is empty");
      if (size > 5 * 1024 * 1024) bad("Files can be 5 MB at most", 413);
      stored = { name, type, size };
    }
    d.submissions.push({ id: newId(), userId: user.id, courseId: open.course.id, lessonId: open.lesson.id, version: open.version.version, number: (last?.number || 0) + 1, text, file: stored, status: "submitted", createdAt: now() });
    progressRow(user.id, open.course.id, open.lesson.id);
    audit(user.id, "assignment.submitted", "Lesson", open.lesson.id);
    markActive(user.id, open.course.id);
    return reply(201, { status: "submitted" });
  });

  r.get("/learn/submissions/:id/file", ({ params }) => {
    const user = requireUser();
    const s = db().submissions.find((x) => x.id === oid(params.id) && x.userId === user.id);
    if (!s?.file) throw new HttpError(404, "File not found");
    return fileStandIn(s);
  });

  r.get("/learn/achievements", () => {
    const user = requireUser();
    const d = db();
    const days = [...new Set(d.activity.filter((a) => a.userId === user.id).map((a) => a.day))];
    const lessons = d.progress.filter((p) => p.userId === user.id && p.completedAt).length;
    const quizzes = d.progress.filter((p) => p.userId === user.id && p.quizPassedAt).length;
    const certs = d.certificates.filter((c) => c.userId === user.id && !c.revokedAt);
    const minAge = new Map(d.courses.map((c) => [c.id, c.minAge]));
    const streak = streaks(days);
    const badge = (id: string, title: string, about: string, earned: boolean, progress: string) => ({ id, title, about, earned, progress: earned ? null : progress });
    const badges = [
      badge("first-lesson", "First step", "Finish your first lesson.", lessons >= 1, `${lessons} of 1 lesson`),
      badge("five-lessons", "Getting going", "Finish five lessons.", lessons >= 5, `${Math.min(lessons, 5)} of 5 lessons`),
      badge("first-quiz", "Quiz star", "Pass your first quiz.", quizzes >= 1, `${quizzes} of 1 quiz`),
      badge("streak-3", "On a roll", "Learn three weeks in a row.", streak.longest >= 3, `${Math.min(streak.longest, 3)} of 3 weeks`),
      badge("streak-8", "Unstoppable", "Learn eight weeks in a row.", streak.longest >= 8, `${Math.min(streak.longest, 8)} of 8 weeks`),
      badge("first-certificate", "Certified", "Earn your first certificate.", certs.length >= 1, `${certs.length} of 1 certificate`),
      ...STAGES.map((s) => {
        const done = certs.some((c) => { const m = minAge.get(c.courseId); return m != null && s.fits(m); });
        return badge(`stage-${s.id}`, s.name, `Finish a ${s.name} course.`, done, "Not yet");
      }),
    ];
    return { streak, counts: { lessons, quizzes, certificates: certs.length }, badges };
  });

  // Public check of a certificate code. Deliberately no personal data.
  r.get("/certificates/verify/:code", ({ params }) => {
    const cert = db().certificates.find((c) => c.code === params.code);
    if (!cert) return { valid: false };
    return { valid: !cert.revokedAt, courseTitle: cert.courseTitle, issuedAt: cert.createdAt, revoked: Boolean(cert.revokedAt) };
  });

  r.get("/certificates/:code", ({ params }) => {
    const user = requireUser();
    const cert = db().certificates.find((c) => c.code === params.code && c.userId === user.id && !c.revokedAt);
    if (!cert) throw new HttpError(404, "Certificate not found");
    return { code: cert.code, courseTitle: cert.courseTitle, name: cert.nameOnCertificate, issuedAt: cert.createdAt, verifyUrl: `${webBase()}/verify/${cert.code}` };
  });
}
