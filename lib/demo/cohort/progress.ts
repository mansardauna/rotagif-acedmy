// Attendance, progress and certificate readiness (services/progress.js), worked out the same way for learners,
// staff and reports. Attendance and progress are kept apart: a learner can attend everything and still owe work.
import { db } from "./store";
import type { Attendance, Cohort, SessionPlan } from "./types";
import { ms } from "./util";

const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : null);

// Sessions that count: held (finished), not cancelled, and marked as needing attendance.
export function heldSessions(cohortId: string, when = Date.now()) {
  return db().sessions
    .filter((s) => s.cohortId === cohortId && s.status === "scheduled" && s.attendanceRequired && ms(s.endsAt) <= when)
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt));
}

export function attendanceFigures(cohort: Cohort, held: SessionPlan[], records: Attendance[]) {
  const byId = new Map(records.map((r) => [r.sessionId, r]));
  const counts: Record<string, number> = { present: 0, late: 0, absent: 0, excused: 0, pending: 0 };
  for (const s of held) counts[byId.get(s.id)?.status ?? "pending"] += 1;
  const lateOk = cohort.rules.lateCountsAsPresent;
  const attended = counts.present + (lateOk ? counts.late : 0);
  const verified = counts.present + counts.late + counts.absent;
  return {
    held: held.length,
    present: counts.present, late: counts.late, absent: counts.absent, excused: counts.excused, pending: counts.pending,
    attended,
    denominator: verified,
    rate: pct(attended, verified),
    formula: `Sessions attended (present${lateOk ? " or late" : ""}) ÷ held sessions with a confirmed record. Excused sessions and sessions waiting for confirmation are not counted.`,
  };
}

const PROJECT_DETAIL: Record<string, string> = { not_started: "Not started", draft: "In progress", submitted: "Submitted, waiting for review", changes_requested: "Changes requested", approved: "Approved" };

export function learnerProgress(cohort: Cohort, userId: string, when = Date.now()) {
  const d = db();
  const held = heldSessions(cohort.id, when);
  const records = d.attendance.filter((a) => a.cohortId === cohort.id && a.userId === userId);
  const attendance = attendanceFigures(cohort, held, records);

  const tasks = d.tasks.filter((t) => t.cohortId === cohort.id && t.published).sort((a, b) => (ms(a.dueAt) || Infinity) - (ms(b.dueAt) || Infinity));
  const subFor = new Map(d.submissions.filter((s) => s.cohortId === cohort.id && s.userId === userId).map((s) => [s.taskId, s]));
  const required = tasks.filter((t) => t.required);
  const list = tasks.map((t) => {
    const s = subFor.get(t.id);
    const state = s?.status ?? (t.dueAt && ms(t.dueAt) < when ? "overdue" : "to_do");
    return { id: t.id, title: t.title, dueAt: t.dueAt, required: t.required, state };
  });
  const taskFigures = {
    required: required.length,
    submitted: required.filter((t) => subFor.has(t.id)).length,
    accepted: required.filter((t) => subFor.get(t.id)?.status === "accepted").length,
    returned: required.filter((t) => subFor.get(t.id)?.status === "returned").length,
    overdue: list.filter((t) => t.required && t.state === "overdue").length,
  };

  const project = d.projects.find((p) => p.cohortId === cohort.id && p.userId === userId);
  const projectState = project?.review ?? "not_started";

  const w = cohort.rules.weights;
  const attendancePart = attendance.rate == null ? 0 : Math.min(attendance.rate / Math.max(cohort.rules.minAttendancePercent, 1), 1);
  const taskPart = taskFigures.required ? taskFigures.accepted / taskFigures.required : 1;
  const projectPart = cohort.rules.projectRequired ? (projectState === "approved" ? 1 : 0) : 1;
  const overall = Math.round(attendancePart * w.attendance + taskPart * w.tasks + projectPart * w.project);

  const requirements = [
    {
      key: "attendance",
      label: `Attendance of at least ${cohort.rules.minAttendancePercent}%`,
      state: attendance.rate == null ? "pending" : attendance.rate >= cohort.rules.minAttendancePercent ? "met" : attendance.pending ? "pending" : "not_met",
      detail: attendance.rate == null ? "No confirmed sessions yet" : `${attendance.rate}% (${attendance.attended} of ${attendance.denominator})${attendance.pending ? `, ${attendance.pending} waiting for confirmation` : ""}`,
    },
    {
      key: "tasks",
      label: "All required tasks accepted",
      state: taskFigures.accepted === taskFigures.required ? "met" : taskFigures.submitted > taskFigures.accepted ? "pending" : "not_met",
      detail: `${taskFigures.accepted} of ${taskFigures.required} accepted`,
    },
  ];
  if (cohort.rules.projectRequired) {
    requirements.push({
      key: "project",
      label: "Final project approved",
      state: projectState === "approved" ? "met" : projectState === "submitted" ? "pending" : "not_met",
      detail: PROJECT_DETAIL[projectState],
    });
  }

  return {
    attendance,
    tasks: { ...taskFigures, list },
    project: projectState,
    overall,
    overallFormula: `Attendance ${w.attendance}% (full marks at the ${cohort.rules.minAttendancePercent}% minimum) + accepted required tasks ${w.tasks}%${cohort.rules.projectRequired ? ` + approved project ${w.project}%` : ` + ${w.project}% (no project required)`}. Opening a link never counts as progress.`,
    requirements,
    certificateReady: requirements.every((r) => r.state === "met"),
  };
}
