// The applicant journey (services/applications.js and services/payments.js): apply, staff decision, offer,
// fee or waiver, guardian consent, confirmed place, account. Emails are not sent in the demo; the links they
// would carry use fixed demo tokens where a tester needs them (see the report in seed.ts).
import { HttpError, newId, now } from "../core";
import { audit, db, found, isStaff } from "./lib";
import type { Application, Cohort, Payment, User } from "./types";
import { ADULT_AGE, DAY, ageOn, code, hex, money, ms, nameKey, randomToken } from "./util";

export const HOLDS_PLACE = ["offered", "accepted", "enrolled"];

const NEXT: Record<string, string[]> = {
  submitted: ["shortlisted", "info_requested", "offered", "waitlisted", "declined", "duplicate"],
  shortlisted: ["info_requested", "offered", "waitlisted", "declined", "duplicate"],
  info_requested: ["shortlisted", "offered", "waitlisted", "declined", "duplicate"],
  waitlisted: ["offered", "declined"],
  offered: ["withdrawn"],
  accepted: ["withdrawn"],
};
export const nextStates = (status: string) => NEXT[status] ?? [];

export const cohortOf = (a: { cohortId: string }) => found(db().cohorts.find((c) => c.id === a.cohortId), "Cohort not found");
export const isChildApplicant = (a: Application, cohort: Cohort) => ageOn(a.birthDate, new Date(cohort.startsOn)) < ADULT_AGE;
export const hasConsent = (a: Application) => db().consents.some((c) => c.applicationId === a.id && c.scope === "participation" && !c.withdrawnAt);
const touch = (a: Application) => { a.updatedAt = now(); };

export function applicationsOpen(c: Cohort, when = Date.now()) {
  return c.status === "open" && (!c.applicationsOpenAt || ms(c.applicationsOpenAt) <= when) && (!c.applicationsCloseAt || ms(c.applicationsCloseAt) > when);
}

function newReference(c: Cohort) {
  for (;;) {
    const reference = `RTG-${c.slug.replace(/[^a-z0-9]/g, "").slice(0, 4).toUpperCase()}-${code(5)}`;
    if (!db().applications.some((a) => a.reference === reference)) return reference;
  }
}

export type ApplyBody = { firstName: string; lastName: string; birthDate: string; email?: string; phone?: string; answers?: Record<string, string>; guardian?: { name: string; relationship: string; email: string } };

export function askGuardian(a: Application) {
  const d = db();
  d.tokens = d.tokens.filter((t) => !(t.applicationId === a.id && t.purpose === "guardian_consent" && !t.usedAt && t.data?.scope !== "showcase"));
  d.tokens.push({ token: randomToken(), purpose: "guardian_consent", applicationId: a.id, expiresAt: new Date(Date.now() + 14 * DAY).toISOString() });
}

export function submitApplication(c: Cohort, body: ApplyBody) {
  if (!applicationsOpen(c)) throw new HttpError(409, "Applications for this cohort are not open");
  const age = ageOn(body.birthDate, new Date(c.startsOn));
  if (age < c.minAge || (c.maxAge != null && age > c.maxAge) || age > 100) {
    throw new HttpError(400, `This cohort is for ages ${c.minAge}${c.maxAge != null ? ` to ${c.maxAge}` : " and over"} when it starts`);
  }
  const child = age < ADULT_AGE;
  if (child && !body.guardian) throw new HttpError(400, "A parent or guardian is needed for applicants under 18");
  if (!child && !body.email) throw new HttpError(400, "Email is required");
  for (const q of c.questions) if (q.required && !String(body.answers?.[q.key] ?? "").trim()) throw new HttpError(400, `Please answer: ${q.label}`);
  const answers = Object.fromEntries(c.questions.map((q) => [q.key, String(body.answers?.[q.key] ?? "").slice(0, 4000)]));
  const key = nameKey(body.firstName, body.lastName);
  const email = body.email?.toLowerCase();
  const twin = db().applications.find((a) => a.cohortId === c.id && !["declined", "withdrawn", "expired", "duplicate"].includes(a.status)
    && ((email && a.email === email) || (a.nameKey === key && ms(a.birthDate) === ms(new Date(body.birthDate).toISOString()))));
  const token = randomToken();
  const at = now();
  const app: Application = {
    id: newId(), cohortId: c.id, reference: newReference(c), token, firstName: body.firstName, lastName: body.lastName, email, phone: body.phone,
    birthDate: new Date(body.birthDate).toISOString(), answers, guardian: child ? body.guardian : undefined, nameKey: key, status: "submitted",
    duplicateOf: twin?.id, history: [{ type: "submitted", at }], createdAt: at, updatedAt: at,
  };
  db().applications.push(app);
  audit(undefined, "application.submitted", "Application", app.id, { cohort: c.slug, child, possibleDuplicate: Boolean(twin) });
  if (child) askGuardian(app);
  return { app, token };
}

export function applicationByToken(token: string) {
  return found(db().applications.find((a) => a.token === token), "This application link is not valid");
}

const latestPayment = (a: Application) => db().payments.filter((p) => p.applicationId === a.id).sort((x, y) => ms(y.createdAt) - ms(x.createdAt))[0];

// What the applicant sees about their own application: no staff notes.
export function applicantView(current: Application) {
  const c = cohortOf(current);
  const app = expireIfLate(current);
  const payment = latestPayment(app);
  const child = isChildApplicant(app, c);
  const shown: Record<string, string> = { info_requested: "We need more information", duplicate: "Replaced by another application" };
  return {
    reference: app.reference,
    firstName: app.firstName,
    status: app.status,
    statusLabel: shown[app.status] ?? app.status.replace("_", " "),
    message: [...app.history].reverse().find((h) => h.type === app.status && h.note && ["info_requested", "declined", "waitlisted", "offered"].includes(h.type))?.note ?? null,
    cohort: { name: c.name, programme: c.programme, startsOn: c.startsOn, endsOn: c.endsOn },
    guardianConsent: child ? (hasConsent(app) ? "given" : "waiting") : "not_needed",
    offer: app.offer?.offeredAt ? { amount: app.offer.amount, currency: app.offer.currency, dueAt: app.offer.dueAt, terms: app.offer.terms, waiversOffered: c.fee.waiversOffered } : null,
    waiver: app.waiver?.requestedAt ? { requestedAt: app.waiver.requestedAt, decided: Boolean(app.waiver.decidedAt), approved: app.waiver.approved ?? null } : null,
    payment: payment ? { status: payment.status, amount: payment.amount, currency: payment.currency, paidAt: payment.paidAt ?? null, reference: payment.reference } : null,
    canPay: app.status === "offered" && (app.offer?.amount ?? 0) > 0 && payment?.status !== "paid" && !app.waiver?.approved && !(app.waiver?.requestedAt && !app.waiver?.decidedAt),
  };
}

const placesTaken = (cohortId: string, except: string) => db().applications.filter((a) => a.cohortId === cohortId && HOLDS_PLACE.includes(a.status) && a.id !== except).length;

export function decide(app: Application, to: string, staff: User, note = "") {
  if (!nextStates(app.status).includes(to)) throw new HttpError(409, `An application that is ${app.status.replace("_", " ")} cannot be moved to ${to.replace("_", " ")}`);
  const c = cohortOf(app);
  const at = now();
  if (to === "offered") {
    if (placesTaken(c.id, app.id) >= c.capacity) throw new HttpError(409, "All places are taken. Waitlist this application, or raise the capacity first.");
    app.offer = { amount: c.fee.amount, currency: c.fee.currency, dueAt: c.fee.amount > 0 ? new Date(Date.now() + c.fee.daysToPay * DAY).toISOString() : null, terms: c.fee.terms, offeredAt: at };
  }
  if (to === "duplicate" && !app.duplicateOf) throw new HttpError(400, "Choose which application this one duplicates first");
  app.status = to;
  app.history.push({ type: to, note, by: staff.id, at });
  touch(app);
  audit(staff.id, `application.${to}`, "Application", app.id, note ? { note } : undefined);
  if (to === "offered") tryConfirm(app);
  return app;
}

// An unpaid offer past its deadline lapses and its place is freed.
export function expireIfLate(app: Application) {
  if (app.status !== "offered" || !app.offer?.dueAt || ms(app.offer.dueAt) > Date.now()) return app;
  if (app.waiver?.requestedAt && !app.waiver.decidedAt) return app;
  for (const p of db().payments.filter((x) => x.applicationId === app.id && x.status === "pending")) verifyPayment(p, "verify");
  if (db().payments.some((p) => p.applicationId === app.id && ["pending", "paid"].includes(p.status))) return app;
  if (app.status !== "offered") return app;
  app.status = "expired";
  app.history.push({ type: "expired", note: "The acceptance deadline passed", at: now() });
  touch(app);
  audit(undefined, "application.expired", "Application", app.id);
  return app;
}
export function expireLateOffers() {
  for (const a of db().applications.filter((x) => x.status === "offered" && x.offer?.dueAt && ms(x.offer.dueAt) < Date.now())) expireIfLate(a);
}

export function requestWaiver(app: Application, reason: string) {
  const c = cohortOf(app);
  if (app.status !== "offered" || !((app.offer?.amount ?? 0) > 0)) throw new HttpError(409, "There is no fee to waive");
  if (!c.fee.waiversOffered) throw new HttpError(409, "Fee waivers are not offered for this cohort");
  if (app.waiver?.requestedAt) throw new HttpError(409, "A waiver has already been requested");
  if (db().payments.some((p) => p.applicationId === app.id && p.status === "paid")) throw new HttpError(409, "The fee is already paid");
  app.waiver = { requestedAt: now(), reason };
  app.history.push({ type: "waiver_requested", note: reason, at: now() });
  touch(app);
  audit(undefined, "application.waiver_requested", "Application", app.id);
}

export function decideWaiver(app: Application, approve: boolean, staff: User, note: string) {
  if (!app.waiver?.requestedAt || app.waiver.decidedAt) throw new HttpError(409, "There is no waiver request waiting");
  if (app.status !== "offered") throw new HttpError(409, "This offer is no longer open");
  const at = now();
  Object.assign(app.waiver, { decidedAt: at, decidedBy: staff.id, approved: approve, note });
  app.history.push({ type: approve ? "waiver_approved" : "waiver_declined", note, by: staff.id, at });
  touch(app);
  audit(staff.id, approve ? "application.waiver_approved" : "application.waiver_declined", "Application", app.id, { note });
  if (approve) tryConfirm(app);
  return app;
}

// A place is confirmed only once the fee is settled and, for a child, a guardian has consented.
export function tryConfirm(app: Application) {
  if (app.status !== "offered") return { confirmed: false, waitingFor: [] as string[] };
  const c = cohortOf(app);
  const waitingFor: string[] = [];
  const feeSettled = !((app.offer?.amount ?? 0) > 0) || app.waiver?.approved === true || db().payments.some((p) => p.applicationId === app.id && p.status === "paid");
  if (!feeSettled) waitingFor.push("fee");
  if (isChildApplicant(app, c) && !hasConsent(app)) waitingFor.push("guardian_consent");
  if (waitingFor.length) return { confirmed: false, waitingFor };
  app.status = "accepted";
  app.history.push({ type: "accepted", note: "Place confirmed", at: now() });
  touch(app);
  audit(undefined, "application.accepted", "Application", app.id);
  sendActivation(app);
  return { confirmed: true, waitingFor };
}

// The activation link would be emailed. In the demo its token is the application's reference, lower-cased,
// with "-activate" (for example /cohort/activate/rtg-vibe-k7m2p-activate), so a tester can follow it.
export function sendActivation(app: Application) {
  const d = db();
  d.tokens = d.tokens.filter((t) => !(t.applicationId === app.id && t.purpose === "activation" && !t.usedAt));
  d.tokens.push({ token: `${app.reference.toLowerCase()}-activate`, purpose: "activation", applicationId: app.id, expiresAt: new Date(Date.now() + 14 * DAY).toISOString() });
}

function activationRequest(token: string) {
  const request = db().tokens.find((t) => t.token === token && t.purpose === "activation" && !t.usedAt && ms(t.expiresAt) > Date.now());
  const app = request && db().applications.find((a) => a.id === request.applicationId);
  if (!request || !app || app.status !== "accepted") throw new HttpError(404, "This link is invalid or has expired");
  const cohort = cohortOf(app);
  if (isChildApplicant(app, cohort) && !hasConsent(app)) throw new HttpError(404, "This link is invalid or has expired");
  return { request, app, cohort };
}

export function activationDetails(token: string) {
  const { app, cohort } = activationRequest(token);
  const child = isChildApplicant(app, cohort);
  const existing = !child && app.email && db().users.some((u) => u.email === app.email);
  return { firstName: app.firstName, cohort: cohort.name, needsUsername: child, email: child ? null : (app.email ?? null), existingAccount: Boolean(existing) };
}

export function activateAccount(token: string, { password, username }: { password?: string; username?: string }) {
  const { request, app, cohort } = activationRequest(token);
  const d = db();
  const child = isChildApplicant(app, cohort);
  if (child && !username) throw new HttpError(400, "Choose a username");
  if (child && d.users.some((u) => u.username === username!.toLowerCase())) throw new HttpError(409, "That username is taken. Choose another.");
  if (!password && (child || !d.users.some((u) => u.email === app.email))) throw new HttpError(400, "Choose a password");
  request.usedAt = now();
  let user = !child && app.email ? d.users.find((u) => u.email === app.email) : undefined;
  if (user) {
    if (isStaff(user) || user.status !== "active") throw new HttpError(409, "Sign in to your existing account, or ask for help");
  } else {
    user = {
      id: newId(), firstName: app.firstName, lastName: app.lastName, birthDate: app.birthDate, email: child ? undefined : app.email, username: child ? username!.toLowerCase() : undefined,
      password, roles: ["learner"], status: "active", mfaEnabled: false, preferences: { reminders: true }, location: { city: "", state: "", country: "Nigeria", share: false }, createdAt: now(),
    };
    d.users.push(user);
  }
  if (!d.enrolments.some((e) => e.userId === user.id && e.cohortId === cohort.id)) {
    d.enrolments.push({ id: newId(), userId: user.id, cohortId: cohort.id, applicationId: app.id, status: "active", onboarding: {}, createdAt: now() });
  }
  for (const c of d.consents) if (c.applicationId === app.id) c.childId = user.id;
  app.status = "enrolled";
  app.userId = user.id;
  app.history.push({ type: "activated", at: now() });
  touch(app);
  audit(user.id, "application.enrolled", "Application", app.id, { cohort: cohort.slug, child });
  return user;
}

// A guardian withdrawing consent closes the child's access at once.
export function consentWithdrawn(app: Application) {
  const d = db();
  app.history.push({ type: "consent_withdrawn", at: now() });
  if (app.status === "accepted") {
    app.status = "offered";
    app.history.push({ type: "offered", note: "Place on hold: guardian consent withdrawn", at: now() });
    d.tokens = d.tokens.filter((t) => !(t.applicationId === app.id && t.purpose === "activation" && !t.usedAt));
  }
  touch(app);
  const user = app.userId ? d.users.find((u) => u.id === app.userId) : undefined;
  if (user) {
    user.status = "pending_guardian";
    if (d.session === user.id) d.session = null;
  }
}

// ---------- Payments (a simulated provider; card details never come here) ----------
const OUTCOME: Record<string, string> = { success: "paid", failed: "failed", abandoned: "cancelled", reversed: "refunded" };

export function startCheckout(app: Application) {
  if (app.status !== "offered") throw new HttpError(409, "This offer is not open for payment");
  if (!((app.offer?.amount ?? 0) > 0)) throw new HttpError(409, "There is no fee to pay");
  if (app.offer?.dueAt && ms(app.offer.dueAt) < Date.now()) throw new HttpError(409, "The deadline to accept this offer has passed. Contact us if you need help.");
  if (app.waiver?.approved) throw new HttpError(409, "Your fee was waived");
  if (app.waiver?.requestedAt && !app.waiver.decidedAt) throw new HttpError(409, "Your waiver request is still being decided");
  for (const p of db().payments.filter((x) => x.applicationId === app.id && x.status === "pending")) verifyPayment(p, "verify");
  if (db().payments.some((p) => p.applicationId === app.id && p.status === "paid")) throw new HttpError(409, "This fee is already paid");
  const at = now();
  const payment: Payment = {
    id: newId(), applicationId: app.id, cohortId: app.cohortId, provider: "simulated", reference: `${app.reference}-P${hex(4).toUpperCase()}`,
    amount: app.offer!.amount, currency: app.offer!.currency, status: "pending", events: [{ source: "checkout", status: "pending", at }], createdAt: at,
  };
  db().payments.push(payment);
  audit(undefined, "payment.checkout_started", "Payment", payment.id, { application: app.reference });
  return { reference: payment.reference, checkoutUrl: `/cohort/pay/simulated/${payment.reference}` };
}

// Records what the (simulated) provider says. Safe to run any number of times.
export function verifyPayment(payment: Payment, source: Payment["events"][number]["source"] = "verify") {
  const result = payment.outcome ?? "not_found";
  const lapsed = result === "not_found" && payment.status === "pending" && ms(payment.createdAt) < Date.now() - 3600 * 1000;
  const to = lapsed ? "expired" : OUTCOME[result];
  if (!to || to === payment.status) return payment;
  if (payment.status === "paid" && to !== "refunded") return payment;
  payment.status = to;
  if (to === "paid") Object.assign(payment, { paidAt: now(), fees: Math.round(payment.amount * 0.015), channel: "card" });
  payment.events.push({ source, status: to, at: now() });
  audit(undefined, `payment.${to}`, "Payment", payment.id, { source });
  if (to === "paid") paid(payment);
  return payment;
}

function paid(payment: Payment) {
  const app = found(db().applications.find((a) => a.id === payment.applicationId));
  if (db().payments.some((p) => p.applicationId === app.id && p.status === "paid" && p.id !== payment.id)) {
    payment.events.push({ source: "verify", status: "paid", note: "Second payment for the same offer: refund needed", at: now() });
    audit(undefined, "payment.duplicate", "Payment", payment.id);
    return;
  }
  app.history.push({ type: "paid", note: `${money(payment.amount, payment.currency)} (${payment.reference})`, at: now() });
  touch(app);
  if (app.status === "expired") { audit(undefined, "payment.after_expiry", "Payment", payment.id); return; }
  if (app.status === "offered") tryConfirm(app);
}

const STAFF_MOVES: Record<string, string[]> = { pending: ["cancelled", "expired"], paid: ["refunded", "disputed"], disputed: ["paid", "refunded"] };

export function staffMark(payment: Payment, to: string, staff: User, note: string) {
  if (!STAFF_MOVES[payment.status]?.includes(to)) throw new HttpError(409, `A ${payment.status} payment cannot be marked ${to}`);
  if (to === "paid" && !payment.events.some((e) => e.status === "paid" && e.source !== "staff")) throw new HttpError(409, "Only a payment the provider confirmed can return to paid");
  payment.status = to;
  payment.events.push({ source: "staff", status: to, note, by: staff.id, at: now() });
  audit(staff.id, `payment.marked_${to}`, "Payment", payment.id, { note });
  return payment;
}
