// routes/payments.js (financeRouter) and routes/reports.js: payment reconciliation for finance staff, and programme
// figures for report viewers. Exports are made as files in the browser; each records who took it and why.
import { HttpError, download, type createRouter, type Req } from "../core";
import { staffMark, verifyPayment } from "./journey";
import { audit, csvCell, db, found, isDay, isId, requireRole, text, visibleCohorts } from "./lib";
import type { Cohort, User } from "./types";
import { ms } from "./util";

type Router = ReturnType<typeof createRouter>;
const PAYMENT_STATES = ["pending", "paid", "failed", "cancelled", "expired", "refunded", "disputed"];

function dateRange(req: Req) {
  const from = req.query.get("from") || undefined;
  const to = req.query.get("to") || undefined;
  if ((from && !isDay(from)) || (to && !isDay(to))) throw new HttpError(400, "Enter dates as YYYY-MM-DD");
  return { from: from ? ms(`${from}T00:00:00Z`) : -Infinity, to: to ? ms(`${to}T23:59:59Z`) : Infinity };
}

function paymentRows(req: Req, user: User) {
  const cohortId = req.query.get("cohortId") || undefined;
  const status = req.query.get("status") || undefined;
  if (cohortId && !isId(cohortId)) throw new HttpError(400, "Choose a cohort");
  if (status && !PAYMENT_STATES.includes(status)) throw new HttpError(400, "Choose a payment status");
  const { from, to } = dateRange(req);
  const d = db();
  const cohorts = visibleCohorts(user);
  const names = new Map(cohorts.map((c) => [c.id, c.name]));
  const rows = d.payments
    .filter((p) => (cohortId ? p.cohortId === cohortId : names.has(p.cohortId)) && (!status || p.status === status) && ms(p.createdAt) >= from && ms(p.createdAt) <= to)
    .sort((a, b) => ms(b.createdAt) - ms(a.createdAt)).slice(0, 2000)
    .map((p) => {
      const app = d.applications.find((a) => a.id === p.applicationId);
      return {
        reference: p.reference, provider: p.provider, application: app?.reference, applicant: app ? `${app.firstName} ${app.lastName}` : "", applicationStatus: app?.status,
        cohort: names.get(p.cohortId) ?? "", offered: app?.offer?.amount ?? null, amount: p.amount, currency: p.currency, fees: p.fees ?? null,
        net: p.fees != null ? p.amount - p.fees : null, status: p.status, paidAt: p.paidAt ?? null, createdAt: p.createdAt,
        needsRefund: p.events.some((e) => /refund needed/.test(e.note ?? "")) && p.status === "paid",
        events: p.events.map((e) => ({ source: e.source, status: e.status, note: e.note, at: e.at })),
      };
    });
  return { cohorts: cohorts.map((c) => ({ id: c.id, name: c.name })), rows };
}

const DEFINITIONS = {
  applicants: "Applications received, not counting ones closed as duplicates of another.",
  offered: "Applications that were offered a place at any point (from the application history).",
  confirmed: "Applications whose place was confirmed: fee paid or waived where needed, and guardian consent for under-18s.",
  enrolled: "Unique people with an account in the cohort, not withdrawn.",
  attendanceRate: "Present (and late, where the cohort counts late as present) ÷ confirmed records for held, attendance-required sessions. Excused and unconfirmed records are left out.",
  completed: "Enrolled learners whose enrolment is marked completed (a certificate was approved).",
  certificates: "Certificates issued and not revoked.",
};

function cohortFigures(c: Cohort) {
  const d = db();
  const apps = d.applications.filter((a) => a.cohortId === c.id && a.status !== "duplicate");
  const ever = (type: string) => apps.filter((a) => a.history.some((h) => h.type === type)).length;
  const held = new Set(d.sessions.filter((s) => s.cohortId === c.id && s.status === "scheduled" && s.attendanceRequired && ms(s.endsAt) <= Date.now()).map((s) => s.id));
  const records = d.attendance.filter((a) => held.has(a.sessionId));
  const count = (s: string) => records.filter((r) => r.status === s).length;
  const attended = count("present") + (c.rules.lateCountsAsPresent ? count("late") : 0);
  const verified = count("present") + count("late") + count("absent");
  return {
    id: c.id, name: c.name, programme: c.programme, startsOn: c.startsOn, status: c.status,
    applicants: apps.length, offered: ever("offered"), confirmed: ever("accepted"),
    enrolled: d.enrolments.filter((e) => e.cohortId === c.id && e.status !== "withdrawn").length,
    sessionsHeld: held.size, attendanceRate: verified ? Math.round((attended / verified) * 1000) / 10 : null, pendingAttendance: count("pending"),
    completed: d.enrolments.filter((e) => e.cohortId === c.id && e.status === "completed").length,
    certificates: d.certificates.filter((x) => x.cohortId === c.id && !x.revokedAt).length,
  };
}

function reportRows(req: Req, user: User) {
  const programme = req.query.get("programme") || undefined;
  const status = req.query.get("status") || undefined;
  if (status && !["draft", "open", "running", "closed"].includes(status)) throw new HttpError(400, "Choose a status");
  const { from, to } = dateRange(req);
  return visibleCohorts(user).filter((c) => (!programme || c.programme === programme) && (!status || c.status === status) && ms(c.startsOn) >= from && ms(c.startsOn) <= to)
    .sort((a, b) => ms(b.startsOn) - ms(a.startsOn)).map(cohortFigures);
}

const exportReason = (req: Req) => {
  const reason = (req.query.get("reason") ?? "").trim();
  if (reason.length < 5) throw new HttpError(400, "Say what the export is for");
  return reason;
};

export function financeRoutes(server: Router) {
  const finance = () => requireRole("admin", "finance");

  server.get("/finance/payments", (req) => paymentRows(req, finance()));

  server.get("/finance/payments.csv", (req) => {
    const user = finance();
    const reason = exportReason(req);
    const { rows } = paymentRows(req, user);
    const cols = ["reference", "application", "applicant", "cohort", "currency", "amount", "fees", "net", "status", "paidAt", "createdAt", "needsRefund"] as const;
    const major = (v: unknown) => (v == null ? "" : (Number(v) / 100).toFixed(2));
    const lines = rows.map((r) => cols.map((c) => csvCell(["amount", "fees", "net"].includes(c) ? major(r[c]) : r[c])).join(","));
    audit(user.id, "payment.exported", "Payment", null, { reason, rows: rows.length });
    return download("payments.csv", "text/csv", `${[cols.join(","), ...lines].join("\n")}\n`);
  });

  server.post("/finance/payments/:reference/mark", (req) => {
    const status = req.body.status;
    if (!["cancelled", "expired", "refunded", "disputed", "paid"].includes(status)) throw new HttpError(400, "Choose a status");
    const note = text(req.body.note, "Note", { min: 5, max: 1000, message: typeof req.body.note === "string" && req.body.note.trim().length >= 5 ? undefined : "Record the reason and any provider reference" });
    const user = finance();
    const payment = found(db().payments.find((p) => p.reference === req.params.reference), "Payment not found");
    return { status: staffMark(payment, status, user, note).status };
  });

  server.post("/finance/payments/:reference/check", (req) => {
    finance();
    const payment = found(db().payments.find((p) => p.reference === req.params.reference), "Payment not found");
    return { status: verifyPayment(payment, "verify").status };
  });

  const viewers = () => requireRole("admin", "manager", "viewer");

  server.get("/reports", (req) => {
    const user = viewers();
    return { cohorts: reportRows(req, user), definitions: DEFINITIONS, programmes: [...new Set(db().cohorts.map((c) => c.programme))] };
  });

  // Aggregate figures only. No names, so children are never identified in an export.
  server.get("/reports/export.csv", (req) => {
    const user = viewers();
    const reason = exportReason(req);
    const data = reportRows(req, user);
    const cols = ["name", "programme", "startsOn", "status", "applicants", "offered", "confirmed", "enrolled", "sessionsHeld", "attendanceRate", "pendingAttendance", "completed", "certificates"] as const;
    const lines = [cols.join(","), ...data.map((r) => cols.map((c) => csvCell(c === "startsOn" ? r.startsOn.slice(0, 10) : r[c])).join(","))];
    audit(user.id, "report.exported", "Report", null, { reason, filters: Object.fromEntries(req.query), rows: data.length });
    return download("cohort-figures.csv", "text/csv", `${lines.join("\n")}\n`);
  });
}
