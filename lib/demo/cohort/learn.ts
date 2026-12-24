// routes/learn.js: what a learner sees and does in their cohort. Every route checks the learner is enrolled in that
// cohort and returns only their own records.
import { HttpError, download, newId, now, reply, type createRouter } from "../core";
import { audit, db, found, learnerCohort, nameOf, requireUser, text, webBase } from "./lib";
import { attendanceFigures, heldSessions, learnerProgress } from "./progress";
import type { Attendance, Cohort, SessionPlan } from "./types";
import { ADULT_AGE, ageOn, ms } from "./util";

type Router = ReturnType<typeof createRouter>;

const sessionOut = (s: SessionPlan, record?: Attendance) => ({
  id: s.id, title: s.title, description: s.description, startsAt: s.startsAt, endsAt: s.endsAt, joinUrl: s.status === "cancelled" ? "" : s.joinUrl, location: s.location,
  facilitators: s.facilitatorIds.map((f) => nameOf(f, "Facilitator")!), materials: s.materials, recordingUrl: s.recordingUrl, attendanceRequired: s.attendanceRequired,
  status: s.status, changes: s.changes.map((c) => ({ note: c.note, at: c.at })),
  attendance: record ? { status: record.status, checkedInAt: record.checkedInAt, appeal: record.appeal?.at ? record.appeal : null } : null,
});
const byStart = (a: SessionPlan, b: SessionPlan) => ms(a.startsAt) - ms(b.startsAt);
const notices = (c: Cohort) => db().announcements.filter((n) => n.cohortId === c.id && n.publishedAt).sort((a, b) => ms(b.publishedAt) - ms(a.publishedAt))
  .map((n) => ({ id: n.id, title: n.title, body: n.body, urgent: n.urgent, publishedAt: n.publishedAt }));

// iCalendar (lib/calendar.js): times in UTC, so every calendar app shows them in the learner's own time zone.
const stamp = (d: string) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s = "") => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const fold = (line: string) => line.match(/.{1,73}/gu)?.join("\r\n ") ?? line;
function calendarFile(c: Cohort, sessions: SessionPlan[]) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ROTAGI//Cohort Portal//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${icsText(c.name)}`];
  for (const s of sessions) {
    lines.push("BEGIN:VEVENT", `UID:${s.id}@rotagi-cohort-portal`, `DTSTAMP:${stamp(s.updatedAt ?? now())}`, `DTSTART:${stamp(s.startsAt)}`, `DTEND:${stamp(s.endsAt)}`,
      `SUMMARY:${icsText(`${c.name}: ${s.title}`)}`, `DESCRIPTION:${icsText(`${s.description ? `${s.description}\n\n` : ""}Join from your portal: ${webBase()}/learn/${c.id}/sessions`)}`,
      ...(s.location ? [`LOCATION:${icsText(s.location)}`] : []), "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

// The learner map: opt-in, counts only. Under-18s are never counted, and a city with fewer than 2 people is only
// counted in its state, so nobody can be picked out.
const MAP_MIN_CITY = 2;
const placeKey = (...parts: string[]) => parts.map((p) => String(p ?? "").trim().toLowerCase()).join("|");

export function learnRoutes(server: Router) {
  server.get("/learn/cohorts", () => {
    const user = requireUser();
    const d = db();
    return {
      cohorts: d.enrolments.filter((e) => e.userId === user.id && e.status !== "withdrawn").flatMap((e) => {
        const c = d.cohorts.find((x) => x.id === e.cohortId);
        return c ? [{ id: c.id, name: c.name, programme: c.programme, startsOn: c.startsOn, endsOn: c.endsOn, enrolment: e.status, communityEnabled: c.communityEnabled }] : [];
      }),
    };
  });

  server.get("/learn/:cohortId/overview", (req) => {
    const user = requireUser();
    const { cohort, enrolment } = learnerCohort(user, req.params.cohortId);
    const d = db();
    const t = Date.now();
    const next = d.sessions.filter((s) => s.cohortId === cohort.id && s.status === "scheduled" && ms(s.endsAt) > t).sort(byStart)[0];
    const progress = learnerProgress(cohort, user.id, t);
    const project = d.projects.find((p) => p.cohortId === cohort.id && p.userId === user.id);
    const feedback = d.submissions.filter((s) => s.userId === user.id && s.cohortId === cohort.id && s.reviews.length).sort((a, b) => ms(b.updatedAt) - ms(a.updatedAt)).slice(0, 2);
    const missed = d.attendance.filter((a) => a.cohortId === cohort.id && a.userId === user.id && a.status === "absent" && !a.appeal?.at).length;
    const returned = progress.tasks.list.find((x) => x.state === "returned");
    const overdue = progress.tasks.list.find((x) => x.state === "overdue");
    const due = progress.tasks.list.find((x) => x.state === "to_do");
    const nextAction = returned
      ? { label: `Update "${returned.title}" using the feedback`, href: `/learn/${cohort.id}/tasks/${returned.id}` }
      : overdue
        ? { label: `Hand in "${overdue.title}" (overdue)`, href: `/learn/${cohort.id}/tasks/${overdue.id}` }
        : !project?.title
          ? { label: "Start your project", href: `/learn/${cohort.id}/project` }
          : due
            ? { label: `Hand in "${due.title}"`, href: `/learn/${cohort.id}/tasks/${due.id}` }
            : next
              ? { label: `Get ready for "${next.title}"`, href: `/learn/${cohort.id}/sessions` }
              : { label: "See your progress", href: `/learn/${cohort.id}/progress` };
    const ready = [
      { key: "account", label: "Set up your account", done: true },
      { key: "expectations", label: "Read what is expected of you", done: Boolean(enrolment.onboarding?.expectationsReadAt), href: `/learn/${cohort.id}/training` },
      { key: "calendar", label: "Add the sessions to your calendar", done: Boolean(enrolment.onboarding?.calendarAddedAt), href: `/learn/${cohort.id}/sessions` },
      { key: "project", label: "Give your project a title", done: Boolean(project?.title), href: `/learn/${cohort.id}/project` },
      { key: "help", label: "Know where to get help", done: Boolean(enrolment.onboarding?.helpSeenAt), href: `/learn/${cohort.id}/help` },
    ];
    return {
      firstName: user.firstName,
      cohort: { id: cohort.id, name: cohort.name, programme: cohort.programme, summary: cohort.summary, startsOn: cohort.startsOn, endsOn: cohort.endsOn, timezone: cohort.timezone, communityEnabled: cohort.communityEnabled },
      nextSession: next ? sessionOut(next) : null,
      nextAction,
      ready,
      notices: notices(cohort).slice(0, 3),
      progress: { overall: progress.overall, attendance: progress.attendance, tasks: { required: progress.tasks.required, accepted: progress.tasks.accepted, overdue: progress.tasks.overdue }, project: progress.project },
      missedUnexplained: missed,
      feedback: feedback.map((f) => {
        const task = d.tasks.find((x) => x.id === f.taskId);
        const r = f.reviews.at(-1)!;
        return { task: task?.title, taskId: task?.id, outcome: r.outcome, text: r.feedback, score: r.score ?? null, maxScore: task?.maxScore ?? null, rubricScores: r.rubricScores?.length ? [...r.rubricScores] : null, at: r.at };
      }),
    };
  });

  server.post("/learn/:cohortId/ready/:step", (req) => {
    const { enrolment } = learnerCohort(requireUser(), req.params.cohortId);
    const field = ({ expectations: "expectationsReadAt", calendar: "calendarAddedAt", help: "helpSeenAt" } as const)[req.params.step as "expectations" | "calendar" | "help"];
    if (!field) throw new HttpError(404, "Not found");
    enrolment.onboarding ??= {};
    enrolment.onboarding[field] ??= now();
    return reply(204, {});
  });

  server.get("/learn/:cohortId/training", (req) => {
    const { cohort } = learnerCohort(requireUser(), req.params.cohortId);
    const d = db();
    const tasks = d.tasks.filter((t) => t.cohortId === cohort.id && t.published && t.dueAt);
    const sessions = d.sessions.filter((s) => s.cohortId === cohort.id && s.status === "scheduled");
    return {
      cohort: { name: cohort.name, programme: cohort.programme, outline: cohort.outline, expectations: cohort.expectations, startsOn: cohort.startsOn, endsOn: cohort.endsOn, rules: cohort.rules },
      checkpoints: [
        ...sessions.map((s) => ({ kind: "session", title: s.title, at: s.startsAt })),
        ...tasks.map((t) => ({ kind: "task", title: t.title, at: t.dueAt!, required: t.required })),
      ].sort((a, b) => ms(a.at) - ms(b.at)),
    };
  });

  server.get("/learn/:cohortId/sessions", (req) => {
    const user = requireUser();
    const { cohort } = learnerCohort(user, req.params.cohortId);
    const d = db();
    const records = new Map(d.attendance.filter((a) => a.cohortId === cohort.id && a.userId === user.id).map((a) => [a.sessionId, a]));
    return { timezone: cohort.timezone, sessions: d.sessions.filter((s) => s.cohortId === cohort.id).sort(byStart).map((s) => sessionOut(s, records.get(s.id))) };
  });

  server.get("/learn/:cohortId/sessions.ics", (req) => {
    const { cohort, enrolment } = learnerCohort(requireUser(), req.params.cohortId);
    const sessions = db().sessions.filter((s) => s.cohortId === cohort.id && s.status === "scheduled").sort(byStart);
    enrolment.onboarding ??= {};
    enrolment.onboarding.calendarAddedAt ??= now();
    return download(`${cohort.slug}.ics`, "text/calendar", calendarFile(cohort, sessions));
  });

  server.post("/learn/:cohortId/sessions/:sessionId/check-in", (req) => {
    const user = requireUser();
    const { cohort } = learnerCohort(user, req.params.cohortId);
    const session = found(db().sessions.find((s) => s.id === req.params.sessionId && s.cohortId === cohort.id && s.status === "scheduled"), "Session not found");
    const t = Date.now();
    if (t < ms(session.startsAt) - 15 * 60 * 1000 || t > ms(session.endsAt)) throw new HttpError(409, "Check-in is open from 15 minutes before the session until it ends");
    let record = db().attendance.find((a) => a.sessionId === session.id && a.userId === user.id);
    if (!record) {
      record = { id: newId(), sessionId: session.id, cohortId: cohort.id, userId: user.id, status: "pending", history: [] };
      db().attendance.push(record);
    }
    record.checkedInAt = now();
    return { status: record.status, checkedInAt: record.checkedInAt };
  });

  server.get("/learn/:cohortId/attendance", (req) => {
    const user = requireUser();
    const { cohort } = learnerCohort(user, req.params.cohortId);
    const held = heldSessions(cohort.id);
    const records = db().attendance.filter((a) => a.cohortId === cohort.id && a.userId === user.id);
    const byId = new Map(records.map((r) => [r.sessionId, r]));
    return {
      figures: attendanceFigures(cohort, held, records),
      sessions: held.map((s) => {
        const r = byId.get(s.id);
        return {
          id: s.id, title: s.title, startsAt: s.startsAt, status: r?.status ?? "pending",
          canAppeal: Boolean(r && ["absent", "late"].includes(r.status) && !r.appeal?.at),
          appeal: r?.appeal?.at ? { reason: r.appeal.reason, at: r.appeal.at, outcome: r.appeal.outcome ?? null, note: r.appeal.note ?? null } : null,
          changes: (r?.history ?? []).map((h) => ({ from: h.from, to: h.to, reason: h.reason, at: h.at })),
        };
      }),
    };
  });

  server.post("/learn/:cohortId/attendance/:sessionId/appeal", (req) => {
    const reason = text(req.body.reason, "Reason", { min: 10, max: 2000, message: typeof req.body.reason === "string" && req.body.reason.trim().length >= 10 ? undefined : "Explain in a sentence or two" });
    const user = requireUser();
    const { cohort } = learnerCohort(user, req.params.cohortId);
    const record = db().attendance.find((a) => a.cohortId === cohort.id && a.sessionId === req.params.sessionId && a.userId === user.id && ["absent", "late"].includes(a.status) && !a.appeal?.at);
    if (!record) throw new HttpError(409, "There is nothing to explain for this session, or you already have");
    record.appeal = { reason, at: now() };
    audit(user.id, "attendance.appealed", "Attendance", record.id);
    return reply(201, { ok: true });
  });

  server.get("/learn/:cohortId/progress", (req) => {
    const user = requireUser();
    const { cohort } = learnerCohort(user, req.params.cohortId);
    const certificate = db().certificates.find((c) => c.cohortId === cohort.id && c.userId === user.id && !c.revokedAt);
    return { progress: learnerProgress(cohort, user.id), certificate: certificate ? { code: certificate.code, issuedAt: certificate.createdAt } : null };
  });

  server.get("/learn/:cohortId/tasks/:taskId", (req) => {
    const user = requireUser();
    const { cohort } = learnerCohort(user, req.params.cohortId);
    const task = found(db().tasks.find((t) => t.id === req.params.taskId && t.cohortId === cohort.id && t.published), "Task not found");
    const sub = db().submissions.find((s) => s.taskId === task.id && s.userId === user.id);
    return {
      task: { id: task.id, title: task.title, instructions: task.instructions, dueAt: task.dueAt, answerType: task.answerType, required: task.required, maxScore: task.maxScore ?? null, rubric: task.rubric.map((c) => ({ criterion: c.criterion, points: c.points })) },
      submission: sub ? { status: sub.status, attempts: sub.attempts, reviews: sub.reviews.map((r) => ({ outcome: r.outcome, feedback: r.feedback, score: r.score ?? null, rubricScores: r.rubricScores?.length ? [...r.rubricScores] : null, at: r.at })) } : null,
    };
  });

  server.post("/learn/:cohortId/tasks/:taskId", (req) => {
    const answer = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (answer.length > 10000) throw new HttpError(400, "Your answer is too long");
    const link = typeof req.body.link === "string" ? req.body.link.trim() : "";
    if (link && !/^https?:\/\/\S+\.\S+/.test(link)) throw new HttpError(400, "Enter a full web address, starting https://");
    if (link && !/^https:\/\//.test(link)) throw new HttpError(400, "Use an https:// link");
    const user = requireUser();
    const { cohort } = learnerCohort(user, req.params.cohortId);
    const task = found(db().tasks.find((t) => t.id === req.params.taskId && t.cohortId === cohort.id && t.published), "Task not found");
    if (task.answerType === "text" && !answer) throw new HttpError(400, "Write your answer");
    if (task.answerType === "link" && !link) throw new HttpError(400, "Add the link to your work");
    if (!answer && !link) throw new HttpError(400, "Write an answer or add a link");
    const existing = db().submissions.find((s) => s.taskId === task.id && s.userId === user.id);
    if (existing?.status === "accepted") throw new HttpError(409, "This task is already accepted");
    if (existing?.status === "submitted") throw new HttpError(409, "Your work is waiting for review");
    const attempt = { text: answer, link, at: now() };
    let sub = existing;
    if (sub) { sub.status = "submitted"; sub.attempts.push(attempt); sub.updatedAt = attempt.at; }
    else {
      sub = { id: newId(), taskId: task.id, cohortId: cohort.id, userId: user.id, status: "submitted", attempts: [attempt], reviews: [], updatedAt: attempt.at };
      db().submissions.push(sub);
    }
    audit(user.id, "task.submitted", "TaskSubmission", sub.id, { attempt: sub.attempts.length });
    return reply(201, { status: sub.status });
  });

  server.get("/learn/:cohortId/resources", (req) => {
    const { cohort } = learnerCohort(requireUser(), req.params.cohortId);
    return {
      resources: db().resources.filter((r) => r.cohortId === cohort.id && r.published).sort((a, b) => ms(b.createdAt) - ms(a.createdAt)).map((r) => ({ id: r.id, title: r.title, kind: r.kind, url: r.url, note: r.note })),
      announcements: notices(cohort),
    };
  });

  server.get("/learn/:cohortId/certificate", (req) => {
    const user = requireUser();
    const { cohort } = learnerCohort(user, req.params.cohortId);
    const certificate = db().certificates.find((c) => c.cohortId === cohort.id && c.userId === user.id && !c.revokedAt);
    const progress = learnerProgress(cohort, user.id);
    return {
      certificate: certificate ? { code: certificate.code, title: certificate.title, name: certificate.nameOnCertificate, issuedAt: certificate.createdAt } : null,
      requirements: progress.requirements,
      ready: progress.certificateReady,
    };
  });

  server.get("/learn/:cohortId/help-articles", (req) => {
    const { cohort } = learnerCohort(requireUser(), req.params.cohortId);
    const articles = db().helpArticles.filter((a) => a.published && (a.cohortId === null || a.cohortId === cohort.id))
      .sort((a, b) => a.section.localeCompare(b.section) || a.order - b.order || ms(a.createdAt) - ms(b.createdAt));
    return { articles: articles.map((a) => ({ id: a.id, section: a.section, question: a.question, answer: a.answer })) };
  });

  server.get("/learn/:cohortId/map", (req) => {
    const user = requireUser();
    learnerCohort(user, req.params.cohortId);
    const d = db();
    const learnerIds = new Set(d.enrolments.filter((e) => ["active", "completed"].includes(e.status)).map((e) => e.userId));
    const cities = new Map<string, { city: string; state: string; country: string; count: number }>();
    const states = new Map<string, { state: string; country: string; count: number }>();
    const countries = new Set<string>();
    let total = 0;
    for (const p of d.users) {
      if (!learnerIds.has(p.id) || p.status !== "active" || !p.location?.share || !p.location.state || !p.birthDate) continue;
      if (ageOn(p.birthDate) < ADULT_AGE) continue;
      const { city, state } = p.location;
      const country = p.location.country || "Nigeria";
      total += 1;
      countries.add(placeKey(country));
      const sk = placeKey(state, country);
      if (!states.has(sk)) states.set(sk, { state, country, count: 0 });
      states.get(sk)!.count += 1;
      if (city) {
        const ck = placeKey(city, state, country);
        if (!cities.has(ck)) cities.set(ck, { city, state, country, count: 0 });
        cities.get(ck)!.count += 1;
      }
    }
    const byCount = (a: { count: number; city?: string; state: string }, b: { count: number; city?: string; state: string }) => b.count - a.count || String(a.city ?? a.state).localeCompare(String(b.city ?? b.state));
    return {
      me: { city: user.location?.city ?? "", state: user.location?.state ?? "", country: user.location?.country || "Nigeria", share: Boolean(user.location?.share) },
      totals: { people: total, cities: cities.size, states: states.size, countries: countries.size },
      cities: [...cities.values()].filter((c) => c.count >= MAP_MIN_CITY).sort(byCount),
      states: [...states.values()].sort(byCount),
    };
  });

  server.put("/learn/:cohortId/map/me", (req) => {
    const place = (v: unknown, fallback: string) => (v === undefined ? fallback : text(v, "Place", { max: 80 }));
    const body = { city: place(req.body.city, ""), state: place(req.body.state, ""), country: place(req.body.country, "Nigeria") || "Nigeria", share: req.body.share };
    if (typeof body.share !== "boolean") throw new HttpError(400, "Say whether to show you on the map");
    if (body.share && !body.state) throw new HttpError(400, "Choose your state to show on the map");
    const user = requireUser();
    learnerCohort(user, req.params.cohortId);
    user.location = { city: body.city, state: body.state, country: body.country, share: body.share };
    audit(user.id, "map.updated", "User", user.id, { share: body.share });
    return { me: { ...user.location } };
  });
}
