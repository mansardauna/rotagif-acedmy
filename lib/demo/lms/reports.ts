// Programme figures and the staff overview (services/reporting.js, routes/reports.js, routes/overview.js).
// Every figure is worked out from the demo's own records, so reports always agree with what testers see elsewhere.
import { download, HttpError, type createRouter } from "../core";
import { ageOn, audit, bad, db, has, isDate, oid, requireRole, requireUser, STAFF_ROLES, twoStepRequired, userById, type Course, type User } from "./db";
import { reviewableCourses } from "./author";

type Router = ReturnType<typeof createRouter>;

export const BANDS = ["10-12", "13-15", "16-18", "19+", "unknown"];
const LATER = ["enrolled", "started", "active", "completed", "certified"] as const;
const STAGES = ["registered", ...LATER] as const;

const DEFINITIONS: [string, string][] = [
  ["Learner", "An account with no staff role. Staff accounts are left out of every figure."],
  ["Registered", "Learner accounts created in the period, including children still waiting for guardian consent. Not tied to a course."],
  ["Enrolled", "Joined a course in the period."],
  ["Started", "Did their first piece of learning in a course in the period: opened lesson work, took a quiz or handed in an assignment."],
  ["Active", "Did any learning in a course in the period."],
  ["Completed", "Finished every released lesson of a course in the period."],
  ["Certified", "Was issued a certificate in the period that has not been revoked."],
  ["Unique learners and enrolments", "A learner on two courses counts once as a unique learner and twice as an enrolment. Course rows therefore add up to enrolments, not to unique learners."],
  ["Stages", "Each stage is counted by its own date, so completions in a period can come from people who enrolled earlier."],
  ["Age band", "Age on the day they enrolled (for registrations, the day they registered)."],
  ["Dates", "Days run midnight to midnight UTC."],
  ["Joined accounts", "When an administrator joins a duplicate account into the one a person keeps, both count as that one person. On a course both accounts joined, the earliest enrolment, activity, completion and certificate dates are used."],
  ["Limits", "Duplicate accounts count twice until an administrator joins them. Daily activity is recorded from the day reporting was added; earlier activity is worked out from saved lesson, quiz and assignment dates."],
];

const bandFor = (birthDate: string | undefined, when: string) => {
  if (!birthDate) return "unknown";
  const age = ageOn(birthDate, when);
  if (age < 10) return "unknown";
  return age <= 12 ? "10-12" : age <= 15 ? "13-15" : age <= 18 ? "16-18" : "19+";
};
const dayOf = (date?: string) => (date ? date.slice(0, 10) : "");

type Filters = { from?: string; to?: string; courseId?: string; band?: string };
type Row = Record<(typeof LATER)[number], boolean> & {
  userId: string; courseId: string; course: string; ageBand: string; registeredOn: string; enrolledOn: string; firstActivityOn: string;
  lastActivityInPeriod: string; completedOn: string; certifiedOn: string;
};

function gather({ from, to, courseId, band }: Filters) {
  const d = db();
  const start = from ? `${from}T00:00:00.000Z` : "";
  const end = to ? new Date(new Date(`${to}T00:00:00Z`).getTime() + 86400000).toISOString() : "9999";
  const within = (date?: string) => Boolean(date) && date! >= start && date! < end;
  const inCourse = (c: string) => !courseId || c === courseId;

  const users = d.users.filter((u) => !u.roles.some((r) => STAFF_ROLES.includes(r)));
  const into = new Map(users.filter((u) => u.mergedInto).map((u) => [u.id, u.mergedInto!]));
  const person = (id: string) => { let c = id; for (let i = 0; into.has(c) && i < 10; i += 1) c = into.get(c)!; return c; };
  const key = (u: string, c: string) => `${person(u)}:${c}`;
  const courseOfLesson = new Map(d.lessons.map((l) => [l.id, l.courseId]));

  const events = new Map<string, string[]>();
  const add = (u: string, c: string | undefined, ...dates: (string | undefined)[]) => {
    if (!c || !inCourse(c)) return;
    const k = key(u, c);
    if (!events.has(k)) events.set(k, []);
    events.get(k)!.push(...(dates.filter(Boolean) as string[]));
  };
  for (const p of d.progress) add(p.userId, p.courseId, p.createdAt, p.contentViewedAt, p.quizPassedAt);
  for (const s of d.submissions) add(s.userId, s.courseId, s.createdAt);
  for (const a of d.attempts) add(a.userId, courseOfLesson.get(a.lessonId), a.createdAt);
  for (const a of d.activity) add(a.userId, a.courseId, `${a.day}T00:00:00.000Z`);

  const learners = new Map(users.filter((u) => u.status !== "merged" && u.status !== "declined").map((u) => [u.id, u]));
  const certified = new Map<string, string>();
  for (const c of d.certificates.filter((x) => !x.revokedAt && inCourse(x.courseId))) {
    const k = key(c.userId, c.courseId);
    if (!certified.has(k) || c.createdAt < certified.get(k)!) certified.set(k, c.createdAt);
  }
  const joined = new Map<string, { userId: string; courseId: string; createdAt: string; completedAt?: string }>();
  for (const e of d.enrolments.filter((x) => inCourse(x.courseId))) {
    const k = key(e.userId, e.courseId);
    const seen = joined.get(k);
    const completedAt = [seen?.completedAt, e.completedAt].filter(Boolean).sort()[0];
    joined.set(k, { userId: person(e.userId), courseId: e.courseId, createdAt: seen && seen.createdAt < e.createdAt ? seen.createdAt : e.createdAt, completedAt });
  }
  const courses = d.courses.filter((c) => inCourse(c.id)).sort((a, b) => a.title.localeCompare(b.title));
  const titles = new Map(courses.map((c) => [c.id, c.title]));

  const rows: Row[] = [...joined.values()].flatMap((e) => {
    const user = learners.get(e.userId);
    if (!user || !titles.has(e.courseId)) return [];
    const ageBand = bandFor(user.birthDate, e.createdAt);
    if (band && ageBand !== band) return [];
    const done = (events.get(key(e.userId, e.courseId)) || []).sort();
    const certificate = certified.get(key(e.userId, e.courseId));
    const inPeriod = done.filter(within);
    return [{
      userId: e.userId, courseId: e.courseId, course: titles.get(e.courseId)!, ageBand,
      registeredOn: dayOf(user.createdAt), enrolledOn: dayOf(e.createdAt), firstActivityOn: dayOf(done[0]), lastActivityInPeriod: dayOf(inPeriod.at(-1)),
      completedOn: dayOf(e.completedAt), certifiedOn: dayOf(certificate),
      enrolled: within(e.createdAt), started: within(done[0]), active: inPeriod.length > 0, completed: within(e.completedAt), certified: within(certificate),
    }];
  });
  const registered = courseId ? null : [...learners.values()].filter((u) => within(u.createdAt) && (!band || bandFor(u.birthDate, u.createdAt) === band));
  return { courses, rows, registered };
}

const unique = (rows: Row[]) => new Set(rows.map((r) => r.userId)).size;
const count = (rows: Row[]) => Object.fromEntries(LATER.map((s) => [s, rows.filter((r) => r[s]).length])) as Record<(typeof LATER)[number], number>;
const people = (rows: Row[]) => Object.fromEntries(LATER.map((s) => [s, unique(rows.filter((r) => r[s]))])) as Record<(typeof LATER)[number], number>;

function summarise({ courses, rows, registered }: { courses: Course[]; rows: Row[]; registered: User[] | null }) {
  return {
    uniqueLearners: { registered: registered?.length ?? null, ...people(rows) },
    enrolments: { registered: null, ...count(rows) },
    byCourse: courses.map((c) => ({ name: c.title, registered: null, ...count(rows.filter((r) => r.courseId === c.id)) })),
    byAgeBand: BANDS.map((b) => ({ name: b, registered: registered ? registered.filter((u) => bandFor(u.birthDate, u.createdAt) === b).length : null, ...people(rows.filter((r) => r.ageBand === b)) })),
  };
}

const cell = (value: unknown) => {
  let t = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[",\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};
const csv = (header: string[], lines: unknown[][]) => `${[header, ...lines].map((line) => line.map(cell).join(",")).join("\r\n")}\r\n`;
const refOf = (id: string) => { let h = 0; for (const ch of `report:${id}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h.toString(16).padStart(8, "0") + id.slice(-4); };

function filtersOf(input: { get(k: string): string | null | undefined }): Filters {
  const pick = (k: string) => input.get(k) || undefined;
  const f: Filters = { from: pick("from"), to: pick("to"), courseId: pick("courseId"), band: pick("band") };
  if (f.from && !isDate(f.from)) bad("Use a real start date");
  if (f.to && !isDate(f.to)) bad("Use a real end date");
  if (f.band && !BANDS.includes(f.band)) bad("Choose an age band from the list");
  if (f.from && f.to && f.from > f.to) bad("The start date is after the end date");
  if (f.courseId && !db().courses.some((c) => c.id === oid(f.courseId, "Course not found"))) throw new HttpError(404, "Course not found");
  return f;
}

export function reportRoutes(r: Router) {
  r.get("/reports", ({ query }) => {
    const u = requireRole("admin", "viewer");
    const data = gather(filtersOf(query));
    return {
      ...summarise(data),
      courses: [...db().courses].sort((a, b) => a.title.localeCompare(b.title)).map((c) => ({ id: c.id, title: c.title })),
      bands: BANDS, definitions: DEFINITIONS, can: { exportEnrolments: has(u, "admin"), seeLog: has(u, "admin") },
    };
  });

  r.post("/reports/export", ({ body }) => {
    const u = requireRole("admin", "viewer");
    const kind = body.kind;
    if (!["summary", "enrolments"].includes(kind)) bad("Choose what to export");
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (reason.length < 5) bad("Say what the export is for");
    if (kind === "enrolments" && !has(u, "admin")) throw new HttpError(403, "Only an administrator can export line by line");
    const filters = filtersOf({ get: (k: string) => (typeof body[k] === "string" ? body[k] : undefined) });
    const data = gather(filters);
    const courseTitle = filters.courseId ? db().courses.find((c) => c.id === filters.courseId)?.title : undefined;
    let out: { text: string; rows: number };
    if (kind === "summary") {
      const s = summarise(data);
      const applied = [filters.from || "start", filters.to || "today", courseTitle || "all courses", filters.band || "all ages"];
      const line = (group: string, name: string, v: Record<(typeof STAGES)[number], number | null>) => [group, name, ...STAGES.map((k) => v[k]), ...applied];
      const lines = [
        line("total", "Unique learners", s.uniqueLearners), line("total", "Enrolments", s.enrolments),
        ...s.byCourse.map((c) => line("course", c.name, c)), ...s.byAgeBand.map((b) => line("age band (unique learners)", b.name, b)),
      ];
      out = { text: csv(["group", "name", ...STAGES, "period_from", "period_to", "course_filter", "age_filter"], lines), rows: lines.length };
    } else {
      const yes = (v: boolean) => (v ? "yes" : "no");
      const lines = data.rows.filter((row) => LATER.some((s) => row[s])).map((row) => [
        refOf(row.userId), row.course, row.ageBand, row.registeredOn, row.enrolledOn, row.firstActivityOn, row.lastActivityInPeriod, row.completedOn, row.certifiedOn, ...LATER.map((s) => yes(row[s])),
      ]);
      out = { text: csv(["learner_ref", "course", "age_band", "registered_on", "enrolled_on", "first_activity_on", "last_activity_in_period", "completed_on", "certified_on", ...LATER.map((s) => `${s}_in_period`)], lines), rows: lines.length };
    }
    audit(u.id, "report.exported", "Report", undefined, { kind, reason, rows: out.rows, filters: { from: filters.from, to: filters.to, band: filters.band, course: courseTitle } });
    return download(`rotagi-${kind}-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv;charset=utf-8", `\uFEFF${out.text}`);
  });

  r.get("/reports/exports", () => {
    requireRole("admin");
    const log = db().audit.filter((e) => e.action === "report.exported").sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50);
    return {
      exports: log.map((e) => {
        const u = userById(e.actorId);
        const filters = Object.fromEntries(Object.entries((e.detail?.filters as Record<string, unknown>) ?? {}).filter(([, v]) => v != null));
        return { id: e.id, by: u ? `${u.firstName} ${u.lastName}` : null, at: e.createdAt, kind: e.detail?.kind, reason: e.detail?.reason, rows: e.detail?.rows, filters };
      }),
    };
  });

  // ---- What is waiting for each role (routes/overview.js) -------------------------------------------------------------
  r.get("/overview", () => {
    const user = requireUser();
    if (twoStepRequired(user)) return { locked: true };
    const d = db();
    const unreleased = (l: (typeof d.lessons)[number]) => !l.publishedVersion || (l.draftRevision || 0) !== (l.publishedRevision || 0);
    const waitingByCourse = (courses: Course[]) => courses
      .map((c) => ({ id: c.id, title: c.title, waiting: d.lessons.filter((l) => l.courseId === c.id && !l.archived && unreleased(l)).length }))
      .filter((c) => c.waiting);
    const body: Record<string, unknown> = { locked: false };
    if (has(user, "author")) {
      const courses = d.courses.filter((c) => c.instructorId === user.id);
      const ids = new Set(courses.map((c) => c.id));
      body.teaching = {
        courses: courses.length,
        learners: new Set(d.enrolments.filter((e) => ids.has(e.courseId)).map((e) => e.userId)).size,
        toReview: d.submissions.filter((s) => ids.has(s.courseId) && s.userId !== user.id && s.status === "submitted").length,
        unreleased: waitingByCourse(courses).reduce((n, c) => n + c.waiting, 0),
      };
    }
    if (has(user, "publisher")) {
      const courses = d.courses.filter((c) => c.instructorId !== user.id).sort((a, b) => a.title.localeCompare(b.title));
      const waiting = waitingByCourse(courses);
      body.approving = { lessons: waiting.reduce((n, c) => n + c.waiting, 0), hidden: courses.filter((c) => !c.published).length, courses: waiting.slice(0, 8) };
    }
    if (has(user, "safeguarding")) {
      const open = d.concerns.filter((c) => c.status !== "closed");
      body.safeguarding = { open: open.length, unassessed: open.filter((c) => c.priority === "unassessed").length, urgent: open.filter((c) => c.priority === "urgent").length, mine: open.filter((c) => c.assignedTo === user.id).length };
    }
    if (has(user, "admin")) {
      const courses = reviewableCourses(user);
      body.administration = {
        accounts: d.users.length, staff: d.users.filter((u) => u.roles.some((r) => r !== "learner")).length,
        awaitingConsent: d.users.filter((u) => u.status === "pending_guardian").length, certificates: d.certificates.filter((c) => !c.revokedAt).length,
        courses: courses.length, visible: courses.filter((c) => c.published).length, toReview: d.submissions.filter((s) => s.status === "submitted" && s.userId !== user.id).length,
      };
    }
    if (has(user, "viewer")) body.reporting = summarise(gather({})).uniqueLearners;
    return body;
  });
}
