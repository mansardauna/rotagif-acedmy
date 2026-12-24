// routes/teach.js: running a cohort day to day — sessions, registers, absence explanations, tasks and reviews.
// Facilitators do this only in the cohorts they are assigned to.
import { HttpError, newId, now, reply, type createRouter, type Req } from "../core";
import { audit, bool, db, found, https, int, isDateTime, isId, nameOf, requireRole, staffCohort, text } from "./lib";
import type { Cohort, SessionPlan, Task, User } from "./types";
import { ms } from "./util";

type Router = ReturnType<typeof createRouter>;
const managers = () => requireRole("admin", "manager");
const teachers = () => requireRole("admin", "manager", "facilitator");

const ATTENDANCE_STATES = ["pending", "present", "late", "absent", "excused"];

function enrolledLearners(cohortId: string) {
  const d = db();
  const ids = new Set(d.enrolments.filter((e) => e.cohortId === cohortId && e.status !== "withdrawn").map((e) => e.userId));
  return d.users.filter((u) => ids.has(u.id)).sort((a, b) => a.firstName.localeCompare(b.firstName) || a.lastName.localeCompare(b.lastName));
}

function checkFacilitators(cohort: Cohort, ids: string[]) {
  if (ids.some((id) => !cohort.facilitatorIds.includes(id))) throw new HttpError(400, "Choose facilitators who are assigned to this cohort");
}

type SessionFields = Omit<SessionPlan, "id" | "cohortId" | "status" | "changes" | "createdAt" | "updatedAt">;
// The session form. With `partial`, only the fields that were sent are read (a PUT keeps what it did not send).
function sessionInput(b: Req["body"], partial = false): Partial<SessionFields> {
  const out: Partial<SessionFields> = {};
  const want = (k: string) => !partial || k in b;
  if (want("title")) out.title = text(b.title, "Title", { min: 2, max: 160 });
  if (want("description")) out.description = text(b.description, "Description", { max: 4000, optional: true });
  if (!isDateTime(b.startsAt)) throw new HttpError(400, "Enter when the session starts");
  if (!isDateTime(b.endsAt)) throw new HttpError(400, "Enter when the session ends");
  out.startsAt = new Date(b.startsAt).toISOString();
  out.endsAt = new Date(b.endsAt).toISOString();
  if (want("joinUrl")) out.joinUrl = https(b.joinUrl, "Join link", true);
  if (want("location")) out.location = text(b.location, "Location", { max: 200, optional: true });
  if (want("facilitatorIds")) {
    const ids = b.facilitatorIds ?? [];
    if (!Array.isArray(ids) || ids.length > 10 || !ids.every(isId)) throw new HttpError(400, "Choose facilitators from the list");
    out.facilitatorIds = ids;
  }
  if (want("materials")) {
    const list = b.materials ?? [];
    if (!Array.isArray(list) || list.length > 20) throw new HttpError(400, "Up to 20 materials");
    out.materials = list.map((m: { label?: unknown; url?: unknown }) => ({ label: text(m?.label, "Material name", { min: 1, max: 120 }), url: https(m?.url, "Material link", true) }));
  }
  if (want("recordingUrl")) out.recordingUrl = https(b.recordingUrl, "Recording link", true);
  if (want("attendanceRequired")) out.attendanceRequired = bool(b.attendanceRequired, "Attendance required", true);
  if (ms(out.endsAt) <= ms(out.startsAt)) throw new HttpError(400, "The session must end after it starts");
  return out;
}

function taskInput(b: Req["body"]): Partial<Task> {
  const out: Partial<Task> = { title: text(b.title, "Title", { min: 2, max: 160 }), instructions: text(b.instructions, "Instructions", { max: 8000, optional: true }) };
  if (b.dueAt !== undefined) {
    if (b.dueAt !== null && !isDateTime(b.dueAt)) throw new HttpError(400, "Enter a valid due date");
    out.dueAt = b.dueAt === null ? null : new Date(b.dueAt).toISOString();
  }
  out.answerType = b.answerType === undefined ? "text_or_link" : (["text", "link", "text_or_link"].includes(b.answerType) ? b.answerType : (() => { throw new HttpError(400, "Choose an answer type"); })());
  out.required = bool(b.required, "Required", true);
  out.published = bool(b.published, "Published", false);
  if (b.maxScore !== undefined) out.maxScore = b.maxScore === null ? null : int(b.maxScore, "Maximum score", 1, 1000);
  if (b.rubric !== undefined) {
    if (!Array.isArray(b.rubric) || b.rubric.length > 20) throw new HttpError(400, "Up to 20 rubric criteria");
    out.rubric = b.rubric.map((c: { criterion?: unknown; points?: unknown }) => ({ criterion: text(c?.criterion, "Criterion", { min: 2, max: 200 }), points: int(c?.points, "Points", 1, 1000) }));
  }
  return out;
}

function teachingSession(user: User, sid: string) {
  const session = found(db().sessions.find((s) => s.id === sid), "Session not found");
  return { session, cohort: staffCohort(user, session.cohortId) };
}

const reviewOut = (r: { outcome: string; feedback: string; score?: number; rubricScores?: number[]; by?: string; at: string }) =>
  ({ outcome: r.outcome, feedback: r.feedback, score: r.score ?? null, rubricScores: r.rubricScores?.length ? [...r.rubricScores] : null, by: r.by, at: r.at });

export function teachRoutes(server: Router) {
  server.get("/teach/cohorts/:id/sessions", (req) => {
    const cohort = staffCohort(requireRole("admin", "manager", "facilitator", "viewer"), req.params.id);
    const d = db();
    return {
      sessions: d.sessions.filter((s) => s.cohortId === cohort.id).sort((a, b) => ms(a.startsAt) - ms(b.startsAt)).map((s) => {
        const attendance: Record<string, number> = {};
        for (const a of d.attendance) if (a.sessionId === s.id) attendance[a.status] = (attendance[a.status] ?? 0) + 1;
        return { ...s, attendance };
      }),
    };
  });

  server.post("/teach/cohorts/:id/sessions", (req) => {
    const user = managers();
    const cohort = staffCohort(user, req.params.id);
    const body = sessionInput(req.body) as SessionFields;
    checkFacilitators(cohort, body.facilitatorIds);
    const session: SessionPlan = { ...body, id: newId(), cohortId: cohort.id, status: "scheduled", changes: [], createdAt: now(), updatedAt: now() };
    db().sessions.push(session);
    audit(user.id, "session.created", "SessionPlan", session.id);
    return reply(201, { id: session.id });
  });

  server.put("/teach/sessions/:sid", (req) => {
    const user = managers();
    const { session, cohort } = teachingSession(user, req.params.sid);
    const fields = sessionInput(req.body, true);
    const changeNote = typeof req.body.changeNote === "string" ? req.body.changeNote.trim().slice(0, 500) : "";
    const moved = ms(fields.startsAt) !== ms(session.startsAt) || ms(fields.endsAt) !== ms(session.endsAt);
    if (fields.facilitatorIds) checkFacilitators(cohort, fields.facilitatorIds);
    const relinked = (fields.joinUrl !== undefined && fields.joinUrl !== session.joinUrl) || (fields.location !== undefined && fields.location !== session.location);
    if ((moved || relinked) && !changeNote) throw new HttpError(400, "Say what changed: learners are told");
    Object.assign(session, fields, { updatedAt: now() });
    if (changeNote) session.changes.push({ note: changeNote, by: user.id, at: now() });
    audit(user.id, "session.updated", "SessionPlan", session.id, { moved, relinked });
    return { ok: true };
  });

  server.post("/teach/sessions/:sid/cancel", (req) => {
    const note = text(req.body.note, "Note", { min: 5, max: 500, message: typeof req.body.note === "string" && req.body.note.trim().length >= 5 ? undefined : "Say why, and what happens instead" });
    const user = managers();
    const { session } = teachingSession(user, req.params.sid);
    session.status = "cancelled";
    session.changes.push({ note: `Cancelled: ${note}`, by: user.id, at: now() });
    session.updatedAt = now();
    audit(user.id, "session.cancelled", "SessionPlan", session.id, { note });
    return { ok: true };
  });

  server.get("/teach/sessions/:sid/register", (req) => {
    const { session, cohort } = teachingSession(teachers(), req.params.sid);
    const records = new Map(db().attendance.filter((a) => a.sessionId === session.id).map((a) => [a.userId, a]));
    return {
      session: { id: session.id, title: session.title, startsAt: session.startsAt, endsAt: session.endsAt, status: session.status, cohort: { id: cohort.id, name: cohort.name } },
      learners: enrolledLearners(cohort.id).map((l) => {
        const r = records.get(l.id);
        return { id: l.id, name: `${l.firstName} ${l.lastName}`, status: r?.status ?? "pending", checkedInAt: r?.checkedInAt ?? null, verified: Boolean(r?.verifiedAt), appeal: r?.appeal?.at ? r.appeal : null };
      }),
    };
  });

  server.put("/teach/sessions/:sid/register", (req) => {
    const marks = req.body.marks;
    if (!Array.isArray(marks) || marks.length < 1 || marks.length > 1000) throw new HttpError(400, "Mark at least one learner");
    for (const m of marks) {
      if (!isId(m?.userId) || !ATTENDANCE_STATES.includes(m?.status)) throw new HttpError(400, "Check the register and try again");
    }
    const user = teachers();
    const { session, cohort } = teachingSession(user, req.params.sid);
    if (session.status === "cancelled") throw new HttpError(409, "This session was cancelled");
    if (ms(session.startsAt) > Date.now()) throw new HttpError(409, "Attendance can be recorded once the session has started");
    const enrolled = new Set(enrolledLearners(cohort.id).map((l) => l.id));
    let changed = 0;
    for (const m of marks as { userId: string; status: string; reason?: string }[]) {
      if (!enrolled.has(m.userId)) throw new HttpError(400, "Someone in this list is not in the cohort");
      const reason = typeof m.reason === "string" ? m.reason.trim().slice(0, 500) : "";
      let record = db().attendance.find((a) => a.sessionId === session.id && a.userId === m.userId);
      if (record?.status === m.status && record.verifiedAt) continue;
      if (record?.verifiedAt && reason.length < 5) throw new HttpError(400, "Give a reason for changing a confirmed record");
      if (!record) {
        record = { id: newId(), sessionId: session.id, cohortId: cohort.id, userId: m.userId, status: "pending", history: [] };
        db().attendance.push(record);
      }
      const at = now();
      record.history.push({ from: record.status, to: m.status, reason, by: user.id, at });
      Object.assign(record, { status: m.status, verifiedBy: user.id, verifiedAt: at });
      changed += 1;
    }
    audit(user.id, "attendance.recorded", "SessionPlan", session.id, { changed });
    return { changed };
  });

  server.get("/teach/cohorts/:id/appeals", (req) => {
    const cohort = staffCohort(teachers(), req.params.id);
    const d = db();
    return {
      appeals: d.attendance.filter((a) => a.cohortId === cohort.id && a.appeal?.at && !a.appeal.outcome).map((a) => {
        const s = d.sessions.find((x) => x.id === a.sessionId);
        return { id: a.id, learner: nameOf(a.userId), session: s?.title ?? "", sessionAt: s?.startsAt ?? null, status: a.status, reason: a.appeal!.reason, at: a.appeal!.at };
      }),
    };
  });

  server.post("/teach/attendance/:aid/appeal", (req) => {
    const upheld = bool(req.body.upheld, "Decision");
    const newStatus = req.body.newStatus;
    if (newStatus !== undefined && !["present", "late", "excused"].includes(newStatus)) throw new HttpError(400, "Choose what the record becomes");
    const note = text(req.body.note, "Note", { min: 5, max: 1000, message: typeof req.body.note === "string" && req.body.note.trim().length >= 5 ? undefined : "Record the reason for the decision" });
    const user = teachers();
    const record = db().attendance.find((a) => a.id === req.params.aid);
    if (!record?.appeal?.at || record.appeal.outcome) throw new HttpError(404, "No open appeal here");
    staffCohort(user, record.cohortId);
    if (upheld && !newStatus) throw new HttpError(400, "Choose what the record becomes");
    const at = now();
    Object.assign(record.appeal, { outcome: upheld ? "upheld" : "rejected", decidedBy: user.id, decidedAt: at, note });
    if (upheld) {
      record.history.push({ from: record.status, to: newStatus, reason: `Appeal upheld: ${note}`, by: user.id, at });
      record.status = newStatus;
    }
    audit(user.id, upheld ? "attendance.appeal_upheld" : "attendance.appeal_rejected", "Attendance", record.id, { note });
    return { ok: true };
  });

  server.get("/teach/cohorts/:id/tasks", (req) => {
    const cohort = staffCohort(teachers(), req.params.id);
    const d = db();
    return {
      tasks: d.tasks.filter((t) => t.cohortId === cohort.id).sort((a, b) => (ms(a.dueAt) || Infinity) - (ms(b.dueAt) || Infinity) || ms(a.createdAt) - ms(b.createdAt)).map((t) => {
        const submissions: Record<string, number> = {};
        for (const s of d.submissions) if (s.taskId === t.id) submissions[s.status] = (submissions[s.status] ?? 0) + 1;
        return { ...t, submissions };
      }),
    };
  });

  server.post("/teach/cohorts/:id/tasks", (req) => {
    const fields = taskInput(req.body);
    const user = teachers();
    const cohort = staffCohort(user, req.params.id);
    const task: Task = { dueAt: null, answerType: "text_or_link", required: true, published: false, maxScore: null, rubric: [], instructions: "", ...fields, title: fields.title!, id: newId(), cohortId: cohort.id, createdAt: now() };
    db().tasks.push(task);
    audit(user.id, "task.created", "Task", task.id);
    return reply(201, { id: task.id });
  });

  server.put("/teach/tasks/:tid", (req) => {
    const fields = taskInput(req.body);
    const user = teachers();
    const task = found(db().tasks.find((t) => t.id === req.params.tid), "Task not found");
    staffCohort(user, task.cohortId);
    Object.assign(task, fields);
    audit(user.id, "task.updated", "Task", task.id);
    return { ok: true };
  });

  server.get("/teach/cohorts/:id/submissions", (req) => {
    const cohort = staffCohort(teachers(), req.params.id);
    const status = req.query.get("status") ?? "submitted";
    if (!["submitted", "accepted", "returned"].includes(status)) throw new HttpError(400, "Choose submitted, accepted or returned");
    const d = db();
    return {
      submissions: d.submissions.filter((s) => s.cohortId === cohort.id && s.status === status).sort((a, b) => ms(a.updatedAt) - ms(b.updatedAt))
        .map((s) => ({ id: s.id, learner: nameOf(s.userId), task: d.tasks.find((t) => t.id === s.taskId)?.title ?? "", attempt: s.attempts.length, at: s.attempts.at(-1)?.at })),
    };
  });

  server.get("/teach/submissions/:sid", (req) => {
    const user = teachers();
    const sub = found(db().submissions.find((s) => s.id === req.params.sid));
    staffCohort(user, sub.cohortId);
    const task = db().tasks.find((t) => t.id === sub.taskId);
    return {
      submission: {
        id: sub.id, learner: nameOf(sub.userId), task: { title: task?.title ?? "", instructions: task?.instructions ?? "", maxScore: task?.maxScore ?? null, rubric: task?.rubric ?? [] },
        status: sub.status, attempts: sub.attempts, reviews: sub.reviews.map(reviewOut),
      },
    };
  });

  server.post("/teach/submissions/:sid/review", (req) => {
    const b = req.body;
    const outcome = b.outcome;
    if (!["accepted", "returned"].includes(outcome)) throw new HttpError(400, "Choose accept or send back");
    const feedback = typeof b.feedback === "string" ? b.feedback.trim().slice(0, 4000) : "";
    if (outcome === "returned" && feedback.length < 5) throw new HttpError(400, "Say what needs changing");
    const score = b.score === undefined ? undefined : int(b.score, "Score", 0, 1000000);
    const rubricScores: number[] | undefined = b.rubricScores === undefined ? undefined : (() => {
      if (!Array.isArray(b.rubricScores) || b.rubricScores.length > 20 || !b.rubricScores.every((n: unknown) => typeof n === "number" && n >= 0)) throw new HttpError(400, "Rubric marks must be numbers");
      return b.rubricScores as number[];
    })();
    const user = teachers();
    const sub = found(db().submissions.find((s) => s.id === req.params.sid));
    staffCohort(user, sub.cohortId);
    const task = db().tasks.find((t) => t.id === sub.taskId);
    if (score !== undefined) {
      if (task?.maxScore == null) throw new HttpError(400, "This task has no score");
      if (score > task.maxScore) throw new HttpError(400, `The score must be between 0 and ${task.maxScore}`);
    }
    if (rubricScores !== undefined) {
      const rubric = task?.rubric ?? [];
      if (rubricScores.length !== rubric.length) throw new HttpError(400, "Give one mark for each rubric criterion");
      rubricScores.forEach((n, i) => { if (n > rubric[i].points) throw new HttpError(400, `"${rubric[i].criterion}" is out of ${rubric[i].points}`); });
    }
    if (sub.status !== "submitted") throw new HttpError(409, "This work was already reviewed");
    sub.status = outcome;
    sub.reviews.push({ outcome, feedback, ...(score !== undefined && { score }), ...(rubricScores && { rubricScores }), by: user.id, at: now() });
    sub.updatedAt = now();
    audit(user.id, `task.${outcome}`, "TaskSubmission", sub.id);
    return { ok: true };
  });
}
