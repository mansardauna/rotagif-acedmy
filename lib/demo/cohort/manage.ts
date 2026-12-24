// routes/manage.js: cohorts, the application queue and decisions, and the learners in a cohort.
import { HttpError, newId, now, reply, type createRouter, type Req } from "../core";
import { HOLDS_PLACE, applicantView, decide, decideWaiver, expireLateOffers, hasConsent, isChildApplicant, nextStates, sendActivation, tryConfirm } from "./journey";
import { anyStaff, audit, bool, db, found, has, int, isDateTime, isDay, isId, nameOf, requireRole, staffCohort, text, visibleCohorts } from "./lib";
import type { Cohort, User } from "./types";
import { POLICY_VERSION, ms } from "./util";

type Router = ReturnType<typeof createRouter>;
const managers = () => requireRole("admin", "manager");

type CohortFields = Omit<Cohort, "id" | "createdAt" | "updatedAt">;
const day = (v: unknown, label: string) => { if (!isDay(v)) throw new HttpError(400, `Enter the ${label} date`); return new Date(`${v}T00:00:00.000Z`).toISOString(); };
const when = (v: unknown, label: string) => {
  if (v === undefined || v === null || v === "") return null;
  if (!isDateTime(v)) throw new HttpError(400, `Enter a valid ${label}`);
  return new Date(v).toISOString();
};
const slug = (v: unknown) => {
  const s = text(v, "Web address").toLowerCase();
  if (!/^[a-z0-9-]{3,60}$/.test(s)) throw new HttpError(400, "Web address: 3-60 lowercase letters, numbers and dashes");
  return s;
};

function cohortInput(b: Req["body"], current?: Cohort): CohortFields {
  const questions = b.questions ?? [];
  if (!Array.isArray(questions) || questions.length > 20) throw new HttpError(400, "Up to 20 questions");
  const facilitatorIds = b.facilitatorIds ?? [];
  if (!Array.isArray(facilitatorIds) || facilitatorIds.length > 30 || !facilitatorIds.every(isId)) throw new HttpError(400, "Choose facilitators from the list");
  const out: CohortFields = {
    slug: slug(b.slug),
    programme: text(b.programme, "Programme", { min: 2, max: 80 }),
    name: text(b.name, "Name", { min: 2, max: 120 }),
    summary: text(b.summary, "Summary", { max: 600, optional: true }),
    outline: text(b.outline, "Outline", { max: 8000, optional: true }),
    expectations: text(b.expectations, "Expectations", { max: 4000, optional: true }),
    startsOn: day(b.startsOn, "start"),
    endsOn: day(b.endsOn, "end"),
    timezone: typeof b.timezone === "string" && b.timezone ? b.timezone : "Africa/Lagos",
    capacity: int(b.capacity, "Capacity", 1, 5000),
    minAge: int(b.minAge, "Minimum age", 10, 100),
    maxAge: b.maxAge == null ? null : int(b.maxAge, "Maximum age", 10, 100),
    applicationsOpenAt: when(b.applicationsOpenAt, "opening time"),
    applicationsCloseAt: when(b.applicationsCloseAt, "closing time"),
    questions: questions.map((q: { key?: unknown; label?: unknown; required?: unknown; long?: unknown }) => {
      if (typeof q?.key !== "string" || !/^[a-z0-9_]{2,40}$/.test(q.key)) throw new HttpError(400, "Question keys: 2-40 lowercase letters, numbers or underscores");
      return { key: q.key, label: text(q.label, "Question", { min: 2, max: 300 }), required: bool(q.required, "Required", false), long: bool(q.long, "Long answer", false) };
    }),
    facilitatorIds,
    rules: current?.rules ?? { minAttendancePercent: 75, lateCountsAsPresent: true, projectRequired: true, weights: { attendance: 40, tasks: 30, project: 30 } },
    fee: current?.fee ?? { amount: 0, currency: "NGN", daysToPay: 7, waiversOffered: true, terms: "" },
    communityEnabled: bool(b.communityEnabled, "Community", false),
    status: b.status === undefined ? "draft" : ["draft", "open", "running", "closed"].includes(b.status) ? b.status : (() => { throw new HttpError(400, "Choose a status"); })(),
  };
  if (b.rules) {
    const r = b.rules;
    const w = r.weights ?? {};
    out.rules = {
      minAttendancePercent: int(Math.round(Number(r.minAttendancePercent)), "Minimum attendance", 0, 100), lateCountsAsPresent: bool(r.lateCountsAsPresent, "Late counts as present"),
      projectRequired: bool(r.projectRequired, "Project required"), weights: { attendance: Number(w.attendance), tasks: Number(w.tasks), project: Number(w.project) },
    };
    if (out.rules.weights.attendance + out.rules.weights.tasks + out.rules.weights.project !== 100) throw new HttpError(400, "Progress weights must add up to 100");
  }
  if (b.fee) {
    const f = b.fee;
    if (!["NGN", "USD", "GHS", "KES", "ZAR"].includes(f.currency)) throw new HttpError(400, "Choose a currency");
    out.fee = { amount: int(f.amount, "Fee", 0, 100_000_000), currency: f.currency, daysToPay: int(f.daysToPay, "Days to pay", 1, 60), waiversOffered: bool(f.waiversOffered, "Waivers offered"), terms: text(f.terms, "Terms", { max: 4000, optional: true }) };
  }
  if (ms(out.endsOn) < ms(out.startsOn)) throw new HttpError(400, "The end date is before the start date");
  if (out.maxAge != null && out.maxAge < out.minAge) throw new HttpError(400, "The maximum age is below the minimum age");
  if (db().cohorts.some((c) => c.slug === out.slug && c.id !== current?.id)) throw new HttpError(409, "Another cohort already uses that web address");
  const facilitators = db().users.filter((u) => out.facilitatorIds.includes(u.id) && u.roles.includes("facilitator")).length;
  if (facilitators !== out.facilitatorIds.length) throw new HttpError(400, "Only people with the Facilitator role can be assigned");
  return out;
}

function managedApplication(user: User, id: string) {
  const app = found(db().applications.find((a) => a.id === id), "Application not found");
  return { app, cohort: staffCohort(user, app.cohortId) };
}

function reasonNote(b: Req["body"], to: string) {
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 2000) : "";
  if (["declined", "withdrawn", "info_requested"].includes(to) && note.length < 5) throw new HttpError(400, "Give a reason; the applicant sees it");
  return note;
}

export function manageRoutes(server: Router) {
  server.get("/manage/cohorts", () => {
    const user = anyStaff();
    const d = db();
    return {
      cohorts: visibleCohorts(user).sort((a, b) => ms(b.startsOn) - ms(a.startsOn)).map((c) => {
        const applications: Record<string, number> = {};
        for (const a of d.applications) if (a.cohortId === c.id) applications[a.status] = (applications[a.status] ?? 0) + 1;
        return { id: c.id, slug: c.slug, name: c.name, programme: c.programme, status: c.status, startsOn: c.startsOn, endsOn: c.endsOn, capacity: c.capacity, applications };
      }),
    };
  });

  server.get("/manage/facilitators", () => {
    managers();
    return { facilitators: db().users.filter((u) => u.roles.includes("facilitator") && u.status === "active").map((f) => ({ id: f.id, name: `${f.firstName} ${f.lastName}` })) };
  });

  server.post("/manage/cohorts", (req) => {
    const user = managers();
    const fields = cohortInput(req.body);
    const cohort: Cohort = { ...fields, id: newId(), createdAt: now(), updatedAt: now() };
    db().cohorts.push(cohort);
    audit(user.id, "cohort.created", "Cohort", cohort.id, { slug: cohort.slug });
    return reply(201, { cohort });
  });

  server.get("/manage/cohorts/:id", (req) => {
    const user = anyStaff();
    const cohort = staffCohort(user, req.params.id);
    const manager = has(user, "admin", "manager");
    const people = db().users.filter((u) => (manager ? u.roles.includes("facilitator") && u.status === "active" : cohort.facilitatorIds.includes(u.id)));
    return {
      cohort,
      placesTaken: db().applications.filter((a) => a.cohortId === cohort.id && HOLDS_PLACE.includes(a.status)).length,
      facilitators: people.map((f) => ({ id: f.id, name: `${f.firstName} ${f.lastName}`, ...(manager ? { email: f.email } : {}) })),
    };
  });

  server.put("/manage/cohorts/:id", (req) => {
    const user = managers();
    const cohort = staffCohort(user, req.params.id);
    Object.assign(cohort, cohortInput(req.body, cohort), { updatedAt: now() });
    audit(user.id, "cohort.updated", "Cohort", cohort.id, { status: cohort.status });
    return { cohort };
  });

  // Start a new cohort from an earlier one: settings, sessions, tasks and resources move by the same number of days.
  server.post("/manage/cohorts/:id/copy", (req) => {
    const s = slug(req.body.slug);
    const name = text(req.body.name, "Name", { min: 2, max: 120 });
    const startsOn = day(req.body.startsOn, "start");
    const user = managers();
    const source = staffCohort(user, req.params.id);
    const d = db();
    if (d.cohorts.some((c) => c.slug === s)) throw new HttpError(409, "Another cohort already uses that web address");
    const shift = ms(startsOn) - ms(source.startsOn);
    const moved = (x?: string | null) => (x ? new Date(ms(x) + shift).toISOString() : (x ?? null));
    const cohort: Cohort = {
      ...structuredClone(source), id: newId(), slug: s, name, startsOn, endsOn: moved(source.endsOn)!, applicationsOpenAt: moved(source.applicationsOpenAt), applicationsCloseAt: moved(source.applicationsCloseAt),
      status: "draft", createdAt: now(), updatedAt: now(),
    };
    d.cohorts.push(cohort);
    const sessions = d.sessions.filter((x) => x.cohortId === source.id && x.status === "scheduled");
    for (const x of sessions) d.sessions.push({ ...structuredClone(x), id: newId(), cohortId: cohort.id, startsAt: moved(x.startsAt)!, endsAt: moved(x.endsAt)!, recordingUrl: "", changes: [], createdAt: now(), updatedAt: now() });
    const tasks = d.tasks.filter((t) => t.cohortId === source.id);
    for (const t of tasks) d.tasks.push({ ...structuredClone(t), id: newId(), cohortId: cohort.id, dueAt: moved(t.dueAt), published: false, createdAt: now() });
    const resources = d.resources.filter((r) => r.cohortId === source.id);
    for (const r of resources) d.resources.push({ ...r, id: newId(), cohortId: cohort.id, createdBy: user.id, createdAt: now() });
    audit(user.id, "cohort.copied", "Cohort", cohort.id, { from: source.id, slug: cohort.slug, sessions: sessions.length, tasks: tasks.length, resources: resources.length });
    return reply(201, { id: cohort.id });
  });

  server.get("/manage/cohorts/:id/applications", (req) => {
    const cohort = staffCohort(managers(), req.params.id);
    expireLateOffers();
    const status = req.query.get("status") ?? "";
    const q = (req.query.get("q") ?? "").trim().toLowerCase().slice(0, 80);
    const apps = db().applications.filter((a) => a.cohortId === cohort.id)
      .filter((a) => (status === "waiver" ? Boolean(a.waiver?.requestedAt && !a.waiver.decidedAt) : !status || a.status === status))
      .filter((a) => !q || [a.reference, a.firstName, a.lastName, a.email ?? ""].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => ms(a.createdAt) - ms(b.createdAt)).slice(0, 500);
    return {
      applications: apps.map((a) => ({
        id: a.id, reference: a.reference, name: `${a.firstName} ${a.lastName}`, status: a.status, child: isChildApplicant(a, cohort),
        possibleDuplicate: Boolean(a.duplicateOf) && a.status !== "duplicate", waiverWaiting: Boolean(a.waiver?.requestedAt && !a.waiver?.decidedAt), submittedAt: a.createdAt,
      })),
    };
  });

  server.get("/manage/applications/:id", (req) => {
    const user = managers();
    const { app, cohort } = managedApplication(user, req.params.id);
    const d = db();
    const twins = d.applications.filter((t) => t.id !== app.id && ((app.email && t.email === app.email) || (t.nameKey === app.nameKey && ms(t.birthDate) === ms(app.birthDate))));
    audit(user.id, "application.viewed", "Application", app.id);
    return {
      application: {
        id: app.id, reference: app.reference, cohort: { id: cohort.id, name: cohort.name, questions: cohort.questions }, firstName: app.firstName, lastName: app.lastName,
        email: app.email, phone: app.phone, birthDate: app.birthDate, child: isChildApplicant(app, cohort), guardian: app.guardian?.email ? app.guardian : null, answers: app.answers,
        status: app.status, next: nextStates(app.status), duplicateOf: app.duplicateOf ?? null, offer: app.offer?.offeredAt ? app.offer : null, waiver: app.waiver?.requestedAt ? app.waiver : null,
        enrolled: Boolean(app.userId), history: app.history.map((h) => ({ type: h.type, note: h.note, at: h.at, by: nameOf(h.by) })),
      },
      applicantSees: applicantView(app),
      possibleDuplicates: twins.map((t) => ({ id: t.id, reference: t.reference, cohort: d.cohorts.find((c) => c.id === t.cohortId)?.name, name: `${t.firstName} ${t.lastName}`, status: t.status, submittedAt: t.createdAt })),
      consents: d.consents.filter((c) => c.applicationId === app.id).map((c) => ({ id: c.id, scope: c.scope, giverName: c.giverName, relationship: c.relationship, method: c.method, grantedAt: c.grantedAt, withdrawnAt: c.withdrawnAt ?? null, policyVersion: c.policyVersion })),
      payments: d.payments.filter((p) => p.applicationId === app.id).sort((a, b) => ms(b.createdAt) - ms(a.createdAt)).map((p) => ({ reference: p.reference, status: p.status, amount: p.amount, currency: p.currency, paidAt: p.paidAt ?? null, createdAt: p.createdAt })),
    };
  });

  server.post("/manage/applications/:id/decide", (req) => {
    const to = text(req.body.to, "Decision");
    const note = reasonNote(req.body, to);
    const user = managers();
    const { app } = managedApplication(user, req.params.id);
    return { status: decide(app, to, user, note).status };
  });

  // The same decision for many applications. One failure does not stop the rest.
  server.post("/manage/cohorts/:id/applications/bulk-decide", (req) => {
    const ids = req.body.ids;
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > 200) throw new HttpError(400, "Choose between 1 and 200 applications");
    const to = text(req.body.to, "Decision");
    const note = reasonNote(req.body, to);
    const user = managers();
    const cohort = staffCohort(user, req.params.id);
    const done: string[] = [];
    const failed: { id: string; error: string }[] = [];
    for (const id of [...new Set(ids.map(String))]) {
      try {
        const app = db().applications.find((a) => a.id === id && a.cohortId === cohort.id);
        if (!app) throw new HttpError(404, "Application not found in this cohort");
        decide(app, to, user, note);
        done.push(id);
      } catch (err) {
        failed.push({ id, error: err instanceof HttpError ? err.message : "Something went wrong" });
      }
    }
    return { done, failed };
  });

  server.post("/manage/applications/:id/duplicate-of", (req) => {
    if (!isId(req.body.otherId)) throw new HttpError(400, "Choose another application");
    const note = text(req.body.note, "Note", { min: 5, max: 2000, message: typeof req.body.note === "string" && req.body.note.trim().length >= 5 ? undefined : "Say how you know they are the same person" });
    const user = managers();
    const { app } = managedApplication(user, req.params.id);
    const other = db().applications.find((a) => a.id === req.body.otherId);
    if (!other || other.id === app.id) throw new HttpError(400, "Choose another application");
    app.duplicateOf = other.id;
    return { status: decide(app, "duplicate", user, note).status };
  });

  server.post("/manage/applications/:id/waiver", (req) => {
    const approve = bool(req.body.approve, "Decision");
    const note = text(req.body.note, "Note", { min: 5, max: 2000, message: typeof req.body.note === "string" && req.body.note.trim().length >= 5 ? undefined : "Record the reason for this decision" });
    const user = managers();
    const { app } = managedApplication(user, req.params.id);
    return { status: decideWaiver(app, approve, user, note).status };
  });

  // Consent given on paper or in person, recorded by staff with a note of the proof.
  server.post("/manage/applications/:id/consent", (req) => {
    const b = req.body;
    const giverName = text(b.giverName, "Name", { min: 2, max: 100 });
    const relationship = text(b.relationship, "Relationship", { min: 2, max: 40 });
    const contact = text(b.contact, "Contact", { min: 5, max: 120 });
    const note = text(b.note, "Note", { min: 10, max: 2000, message: typeof b.note === "string" && b.note.trim().length >= 10 ? undefined : "Describe how consent was obtained and where the proof is kept" });
    const user = managers();
    const { app, cohort } = managedApplication(user, req.params.id);
    if (!isChildApplicant(app, cohort)) throw new HttpError(400, "This applicant is an adult");
    if (hasConsent(app)) throw new HttpError(409, "Consent is already recorded");
    const consent = { id: newId(), applicationId: app.id, childId: app.userId, scope: "participation" as const, policyVersion: POLICY_VERSION, giverName, relationship, giverContact: contact, method: "staff_recorded" as const, recordedBy: user.id, note, grantedAt: now() };
    db().consents.push(consent);
    app.history.push({ type: "consent_given", note: `Recorded by staff: ${note}`, by: user.id, at: now() });
    const child = app.userId ? db().users.find((u) => u.id === app.userId && u.status === "pending_guardian") : undefined;
    if (child) child.status = "active";
    audit(user.id, "consent.recorded", "Consent", consent.id, { applicationId: app.id });
    tryConfirm(app);
    return reply(201, { ok: true });
  });

  server.post("/manage/applications/:id/resend-activation", (req) => {
    const user = managers();
    const { app } = managedApplication(user, req.params.id);
    if (app.status !== "accepted") throw new HttpError(409, "Only a confirmed place that has no account yet gets an activation link");
    sendActivation(app);
    audit(user.id, "application.activation_resent", "Application", app.id);
    return { ok: true };
  });

  server.get("/manage/cohorts/:id/learners", (req) => {
    const cohort = staffCohort(requireRole("admin", "manager", "facilitator"), req.params.id);
    const d = db();
    return {
      learners: d.enrolments.filter((e) => e.cohortId === cohort.id).flatMap((e) => {
        const u = d.users.find((x) => x.id === e.userId);
        return u ? [{ id: u.id, name: `${u.firstName} ${u.lastName}`, contact: u.email ?? u.username, accountStatus: u.status, enrolment: e.status }] : [];
      }),
    };
  });
}

