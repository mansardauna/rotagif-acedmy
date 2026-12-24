// What anyone can reach without signing in: routes/public.js, routes/guardian.js, the applicant's checkout
// (routes/payments.js checkoutRouter), the public showcase and certificate checks.
import { HttpError, newId, now, reply, type createRouter } from "../core";
import { applicantView, applicationByToken, applicationsOpen, cohortOf, consentWithdrawn, requestWaiver, startCheckout, submitApplication, tryConfirm, verifyPayment } from "./journey";
import { audit, bool, db, email, found, isDay, isEmail, text } from "./lib";
import { guardianShowcaseAnswer, guardianShowcaseDetails, publicPage, unpublishForConsent } from "./showcase";
import type { Cohort } from "./types";
import { POLICY_VERSION, ms, randomToken } from "./util";

type Router = ReturnType<typeof createRouter>;

const publicCohort = (c: Cohort) => ({
  slug: c.slug, programme: c.programme, name: c.name, summary: c.summary, startsOn: c.startsOn, endsOn: c.endsOn, timezone: c.timezone,
  minAge: c.minAge, maxAge: c.maxAge ?? undefined, applicationsCloseAt: c.applicationsCloseAt ?? undefined, open: applicationsOpen(c),
  fee: c.fee.amount > 0 ? { amount: c.fee.amount, currency: c.fee.currency, waiversOffered: c.fee.waiversOffered } : null,
});

export function publicRoutes(server: Router) {
  server.get("/cohorts", () => ({
    cohorts: db().cohorts.filter((c) => ["open", "running"].includes(c.status)).sort((a, b) => ms(a.startsOn) - ms(b.startsOn)).map(publicCohort),
  }));

  server.get("/cohorts/:slug", (req) => {
    const c = found(db().cohorts.find((x) => x.slug === req.params.slug.toLowerCase() && ["open", "running"].includes(x.status)), "Cohort not found");
    return { cohort: { ...publicCohort(c), questions: c.questions.map((q) => ({ key: q.key, label: q.label, required: q.required, long: q.long })) } };
  });

  server.post("/cohorts/:slug/apply", (req) => {
    const b = req.body;
    const firstName = text(b.firstName, "First name", { min: 1, max: 60, message: b.firstName ? undefined : "First name is required" });
    const lastName = text(b.lastName, "Last name", { min: 1, max: 60, message: b.lastName ? undefined : "Last name is required" });
    if (!isDay(b.birthDate)) throw new HttpError(400, "Enter your date of birth");
    if (b.email !== undefined && !isEmail(b.email)) throw new HttpError(400, "Enter a valid email");
    let guardian: { name: string; relationship: string; email: string } | undefined;
    if (b.guardian) {
      guardian = {
        name: text(b.guardian.name, "Guardian name", { min: 2, max: 100, message: "Guardian name is required" }),
        relationship: text(b.guardian.relationship, "Relationship", { min: 2, max: 40, message: "Relationship is required" }),
        email: email(b.guardian.email, "Enter a valid guardian email"),
      };
    }
    if (b.acceptPrivacy !== true) throw new HttpError(400, "Please confirm you have read how we use your information");
    const c = found(db().cohorts.find((x) => x.slug === req.params.slug.toLowerCase()), "Cohort not found");
    const answers: Record<string, string> = {};
    for (const [k, v] of Object.entries(b.answers ?? {})) answers[k] = String(v ?? "");
    const { app, token } = submitApplication(c, { firstName, lastName, birthDate: b.birthDate, email: b.email?.trim(), phone: typeof b.phone === "string" ? b.phone.trim() : undefined, answers, guardian });
    return reply(201, { reference: app.reference, token });
  });

  server.get("/applications/:token", (req) => ({ application: applicantView(applicationByToken(req.params.token)) }));

  server.post("/applications/:token/waiver", (req) => {
    const reason = text(req.body.reason, "Reason", { min: 10, max: 2000, message: typeof req.body.reason === "string" && req.body.reason.trim().length >= 10 ? undefined : "Tell us briefly why you need a waiver" });
    const app = applicationByToken(req.params.token);
    requestWaiver(app, reason);
    return { application: applicantView(app) };
  });

  // Lost the link? It would be emailed again to the address on the application, never shown here.
  server.post("/applications/resend", (req) => {
    const reference = text(req.body.reference, "Reference", { min: 5, max: 30 });
    const address = email(req.body.email);
    const app = db().applications.find((a) => a.reference === reference.toUpperCase());
    if (app && (app.email === address || app.guardian?.email === address)) audit(undefined, "application.link_resent", "Application", app.id);
    return { message: "If those details match an application, we have emailed its link." };
  });

  // The simulated provider's "checkout page" answers here (registered before the :token routes).
  server.post("/applications/simulated/:reference", (req) => {
    const outcome = req.body.outcome;
    if (!["success", "failed", "abandoned"].includes(outcome)) throw new HttpError(400, "Choose an outcome");
    const payment = found(db().payments.find((p) => p.reference === req.params.reference), "Payment not found");
    payment.outcome = outcome;
    return { ok: true };
  });

  server.post("/applications/:token/checkout", (req) => startCheckout(applicationByToken(req.params.token)));

  server.post("/applications/:token/payments/:reference/verify", (req) => {
    const app = applicationByToken(req.params.token);
    const payment = found(db().payments.find((p) => p.reference === req.params.reference && p.applicationId === app.id), "Payment not found");
    const checked = verifyPayment(payment, "verify");
    return { payment: { status: checked.status, reference: checked.reference }, application: applicantView(app) };
  });

  // ---------- Guardian consent (the link a parent or guardian is emailed) ----------
  const pendingRequest = (token: string) => {
    const request = db().tokens.find((t) => t.token === token && t.purpose === "guardian_consent" && !t.usedAt && ms(t.expiresAt) > Date.now());
    const app = request && db().applications.find((a) => a.id === request.applicationId);
    if (!request || !app || !app.guardian?.email) throw new HttpError(404, "This consent link is invalid or has expired");
    return { request, app, cohort: cohortOf(app) };
  };

  server.get("/guardian/consent/:token", (req) => {
    const { request, app, cohort } = pendingRequest(req.params.token);
    const showcase = request.data?.scope === "showcase" ? guardianShowcaseDetails(request.data.projectId!) : null;
    return {
      scope: showcase ? "showcase" : "participation", showcase, childFirstName: app.firstName, guardianName: app.guardian!.name, cohort: cohort.name, programme: cohort.programme,
      startsOn: cohort.startsOn, endsOn: cohort.endsOn, fee: cohort.fee.amount > 0 ? { amount: cohort.fee.amount, currency: cohort.fee.currency } : null, policyVersion: POLICY_VERSION,
    };
  });

  server.post("/guardian/consent/:token", (req) => {
    const agree = bool(req.body.agree, "Answer");
    const { request, app } = pendingRequest(req.params.token);
    if (request.usedAt) throw new HttpError(409, "This request was already answered");
    request.usedAt = now();
    if (request.data?.scope === "showcase") return guardianShowcaseAnswer(request.data.projectId!, app, agree);
    if (!agree) {
      app.history.push({ type: "consent_declined", at: now() });
      audit(undefined, "consent.declined", "Application", app.id);
      return { status: "declined" };
    }
    const consent = {
      id: newId(), applicationId: app.id, childId: app.userId, scope: "participation" as const, policyVersion: POLICY_VERSION, giverName: app.guardian!.name,
      relationship: app.guardian!.relationship, giverContact: app.guardian!.email, method: "guardian_link" as const, grantedAt: now(), withdrawToken: randomToken(),
    };
    db().consents.push(consent);
    app.history.push({ type: "consent_given", at: now() });
    audit(undefined, "consent.granted", "Consent", consent.id, { applicationId: app.id });
    tryConfirm(app);
    return { status: "granted" };
  });

  server.post("/guardian/withdraw/:token", (req) => {
    const consent = found(db().consents.find((c) => c.withdrawToken === req.params.token && !c.withdrawnAt), "This link is invalid or consent was already withdrawn");
    consent.withdrawnAt = now();
    const app = db().applications.find((a) => a.id === consent.applicationId);
    if (consent.scope === "participation" && app) consentWithdrawn(app);
    unpublishForConsent(consent);
    audit(undefined, "consent.withdrawn", "Consent", consent.id, { applicationId: consent.applicationId, scope: consent.scope });
    return { status: "withdrawn" };
  });

  // ---------- The public showcase and certificate checks ----------
  server.get("/showcase", () => ({
    projects: db().projects.filter((p) => p.showcase.status === "published").sort((a, b) => ms(b.showcase.publishedAt) - ms(a.showcase.publishedAt)).slice(0, 200).map(publicPage),
  }));

  server.get("/showcase/:slug", (req) => {
    const project = found(db().projects.find((p) => p.showcase.slug === req.params.slug && p.showcase.status === "published"), "This project page is not available");
    return { project: publicPage(project) };
  });

  server.get("/verify/:code", (req) => {
    const cert = found(db().certificates.find((c) => c.code === req.params.code.toUpperCase()), "No certificate has this code");
    const cohort = db().cohorts.find((c) => c.id === cert.cohortId);
    return { name: cert.nameOnCertificate, title: cert.title, issuedAt: cert.createdAt, valid: !cert.revokedAt, programme: cohort?.programme };
  });

  // Anyone can report a concern, signed in or not. Only the safeguarding role can read them (concerns.ts).
  server.post("/concerns", (req) => {
    const allowed = new Set(["message", "contact"]);
    if (Object.keys(req.body).some((k) => !allowed.has(k))) throw new HttpError(400, "Unrecognised field");
    const message = text(req.body.message, "Message", { min: 10, max: 4000, message: typeof req.body.message === "string" && req.body.message.trim().length >= 10 ? undefined : "Please tell us a little more" });
    const contact = req.body.contact === undefined ? undefined : text(req.body.contact, "Contact", { max: 200 });
    const d = db();
    const reporter = d.users.find((u) => u.id === d.session && u.status === "active");
    const concern = { id: newId(), reporterId: reporter?.id, message, contact, status: "new" as const, priority: "unassessed" as const, history: [], createdAt: now() };
    d.concerns.push(concern);
    audit(reporter?.id, "concern.raised", "Concern", concern.id);
    return reply(201, { reference: concern.id });
  });
}
