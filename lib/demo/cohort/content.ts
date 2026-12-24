// routes/content.js: resources, announcements, help articles, help requests (learner and staff) and certificates.
import { HttpError, newId, now, reply, type createRouter, type Req } from "../core";
import { audit, bool, db, found, https, int, isId, learnerCohort, nameOf, requireRole, requireUser, staffCohort, text } from "./lib";
import { learnerProgress } from "./progress";
import type { HelpArticle } from "./types";
import { hex, ms } from "./util";

type Router = ReturnType<typeof createRouter>;
const editors = () => requireRole("admin", "manager", "editor");
const managers = () => requireRole("admin", "manager");
const KINDS = ["guide", "slides", "template", "recording", "classroom", "link"] as const;

function resourceInput(b: Req["body"]) {
  if (!KINDS.includes(b.kind)) throw new HttpError(400, "Choose what kind of resource this is");
  return { title: text(b.title, "Title", { min: 2, max: 160 }), kind: b.kind as string, url: https(b.url, "Link"), note: text(b.note, "Note", { max: 1000, optional: true }), published: bool(b.published, "Published", false) };
}

const articleOut = (a: HelpArticle) => ({ id: a.id, cohortId: a.cohortId, section: a.section, question: a.question, answer: a.answer, order: a.order, published: a.published, updatedAt: a.updatedAt });

// Help article fields; with `partial`, only the ones sent are read.
function articleInput(b: Req["body"], partial: boolean) {
  const out: Partial<HelpArticle> = {};
  const want = (k: string) => !partial || k in b;
  if (want("cohortId")) {
    if (b.cohortId != null && !isId(b.cohortId)) throw new HttpError(400, "Choose a cohort");
    out.cohortId = b.cohortId ?? null;
  }
  if (want("section")) out.section = text(b.section, "Section", { min: 2, max: 80 });
  if (want("question")) out.question = text(b.question, "Question", { min: 3, max: 300 });
  if (want("answer")) out.answer = text(b.answer, "Answer", { min: 3, max: 8000 });
  if (want("order")) out.order = b.order === undefined ? 0 : int(b.order, "Order", 0, 10000);
  if (want("published")) out.published = bool(b.published, "Published", true);
  return out;
}

export function contentRoutes(server: Router) {
  // ---------- Resources and announcements ----------
  server.get("/content/cohorts/:id/resources", (req) => {
    const cohort = staffCohort(editors(), req.params.id);
    const d = db();
    return {
      resources: d.resources.filter((r) => r.cohortId === cohort.id).sort((a, b) => ms(b.createdAt) - ms(a.createdAt)),
      announcements: d.announcements.filter((n) => n.cohortId === cohort.id).sort((a, b) => ms(b.createdAt) - ms(a.createdAt)),
    };
  });

  server.post("/content/cohorts/:id/resources", (req) => {
    const user = editors();
    const cohort = staffCohort(user, req.params.id);
    const resource = { ...resourceInput(req.body), id: newId(), cohortId: cohort.id, createdBy: user.id, createdAt: now() };
    db().resources.push(resource);
    audit(user.id, "resource.created", "Resource", resource.id, { published: resource.published });
    return reply(201, { id: resource.id });
  });

  server.put("/content/resources/:rid", (req) => {
    const user = editors();
    const resource = found(db().resources.find((r) => r.id === req.params.rid));
    staffCohort(user, resource.cohortId);
    Object.assign(resource, resourceInput(req.body));
    audit(user.id, "resource.updated", "Resource", resource.id, { published: resource.published });
    return { ok: true };
  });

  server.post("/content/cohorts/:id/announcements", (req) => {
    const title = text(req.body.title, "Title", { min: 2, max: 160 });
    const body = text(req.body.body, "Message", { min: 2, max: 8000 });
    const urgent = bool(req.body.urgent, "Urgent", false);
    const publish = bool(req.body.publish, "Publish", false);
    const user = editors();
    const cohort = staffCohort(user, req.params.id);
    const notice = { id: newId(), cohortId: cohort.id, title, body, urgent, publishedAt: publish ? now() : null, createdBy: user.id, createdAt: now() };
    db().announcements.push(notice);
    audit(user.id, "announcement.created", "Announcement", notice.id, { published: publish });
    return reply(201, { id: notice.id });
  });

  server.post("/content/announcements/:nid/publish", (req) => {
    const user = editors();
    const notice = found(db().announcements.find((n) => n.id === req.params.nid));
    staffCohort(user, notice.cohortId);
    if (notice.publishedAt) throw new HttpError(409, "Already published");
    notice.publishedAt = now();
    audit(user.id, "announcement.published", "Announcement", notice.id);
    return { ok: true };
  });

  // ---------- Help articles ----------
  server.get("/content/help-articles", (req) => {
    const user = editors();
    const cohortId = req.query.get("cohortId");
    const own = cohortId ? staffCohort(user, cohortId).id : null;
    const articles = db().helpArticles.filter((a) => !cohortId || a.cohortId === null || a.cohortId === own)
      .sort((a, b) => a.section.localeCompare(b.section) || a.order - b.order || ms(a.createdAt) - ms(b.createdAt));
    return { articles: articles.map(articleOut) };
  });

  server.post("/content/help-articles", (req) => {
    const fields = articleInput(req.body, false);
    const user = editors();
    if (fields.cohortId) staffCohort(user, fields.cohortId);
    const article = { ...(fields as Omit<HelpArticle, "id" | "createdAt" | "updatedAt">), id: newId(), createdAt: now(), updatedAt: now() };
    db().helpArticles.push(article);
    audit(user.id, "help_article.created", "HelpArticle", article.id, { published: article.published });
    return reply(201, { article: articleOut(article) });
  });

  server.put("/content/help-articles/:aid", (req) => {
    const user = editors();
    const article = found(db().helpArticles.find((a) => a.id === req.params.aid));
    const fields = articleInput(req.body, true);
    if (fields.cohortId) staffCohort(user, fields.cohortId);
    Object.assign(article, fields, { updatedAt: now() });
    audit(user.id, "help_article.updated", "HelpArticle", article.id, { published: article.published });
    return { article: articleOut(article) };
  });

  server.delete("/content/help-articles/:aid", (req) => {
    const user = editors();
    const d = db();
    const article = found(d.helpArticles.find((a) => a.id === req.params.aid));
    d.helpArticles = d.helpArticles.filter((a) => a.id !== article.id);
    audit(user.id, "help_article.deleted", "HelpArticle", article.id, { section: article.section, question: article.question });
    return { ok: true };
  });

  // ---------- Help requests ----------
  const ticketOut = (t: { id: string; subject: string; status: string; messages: { text: string; staff: boolean; at: string }[]; updatedAt: string }) =>
    ({ id: t.id, subject: t.subject, status: t.status, messages: t.messages.map((m) => ({ text: m.text, staff: m.staff, at: m.at })), updatedAt: t.updatedAt });

  server.get("/help/tickets", () => {
    const user = requireUser();
    return { tickets: db().tickets.filter((t) => t.userId === user.id).sort((a, b) => ms(b.updatedAt) - ms(a.updatedAt)).map(ticketOut) };
  });

  server.post("/help/tickets", (req) => {
    const subject = text(req.body.subject, "Subject", { min: 3, max: 160 });
    const message = text(req.body.text, "Message", { min: 5, max: 4000 });
    const user = requireUser();
    const cohortId = req.body.cohortId;
    if (cohortId !== undefined) {
      if (!isId(cohortId)) throw new HttpError(400, "Choose a cohort");
      learnerCohort(user, cohortId);
    }
    const ticket = { id: newId(), userId: user.id, cohortId, subject, status: "open" as const, messages: [{ text: message, by: user.id, staff: false, at: now() }], createdAt: now(), updatedAt: now() };
    db().tickets.push(ticket);
    return reply(201, { id: ticket.id });
  });

  server.post("/help/tickets/:tid/reply", (req) => {
    const message = text(req.body.text, "Message", { min: 1, max: 4000 });
    const user = requireUser();
    const ticket = found(db().tickets.find((t) => t.id === req.params.tid && t.userId === user.id));
    ticket.messages.push({ text: message, by: user.id, staff: false, at: now() });
    Object.assign(ticket, { status: "open", updatedAt: now() });
    return { ok: true };
  });

  server.get("/help/staff/tickets", (req) => {
    managers();
    const status = req.query.get("status") ?? "open";
    if (!["open", "answered", "closed"].includes(status)) throw new HttpError(400, "Choose open, answered or closed");
    return { tickets: db().tickets.filter((t) => t.status === status).sort((a, b) => ms(a.updatedAt) - ms(b.updatedAt)).map((t) => ({ ...ticketOut(t), from: nameOf(t.userId) })) };
  });

  server.post("/help/staff/tickets/:tid/reply", (req) => {
    const message = text(req.body.text, "Reply", { min: 1, max: 4000 });
    const close = bool(req.body.close, "Close", false);
    const user = managers();
    const ticket = found(db().tickets.find((t) => t.id === req.params.tid));
    ticket.messages.push({ text: message, by: user.id, staff: true, at: now() });
    Object.assign(ticket, { status: close ? "closed" : "answered", updatedAt: now() });
    audit(user.id, "ticket.answered", "Ticket", ticket.id);
    return { ok: true };
  });

  // ---------- Certificates ----------
  server.get("/content/cohorts/:id/certificates", (req) => {
    const cohort = staffCohort(managers(), req.params.id);
    const d = db();
    const issued = d.certificates.filter((c) => c.cohortId === cohort.id).sort((a, b) => ms(a.createdAt) - ms(b.createdAt));
    const byUser = new Map(issued.map((c) => [c.userId, c]));
    return {
      learners: d.enrolments.filter((e) => e.cohortId === cohort.id && e.status !== "withdrawn").flatMap((e) => {
        const u = d.users.find((x) => x.id === e.userId);
        if (!u) return [];
        const progress = learnerProgress(cohort, u.id);
        const cert = byUser.get(u.id);
        return [{ userId: u.id, name: `${u.firstName} ${u.lastName}`, ready: progress.certificateReady, requirements: progress.requirements, certificate: cert ? { code: cert.code, revoked: Boolean(cert.revokedAt) } : null }];
      }),
    };
  });

  server.post("/content/cohorts/:id/certificates/:userId", (req) => {
    const user = managers();
    const cohort = staffCohort(user, req.params.id);
    const d = db();
    const enrolment = found(d.enrolments.find((e) => e.cohortId === cohort.id && e.userId === req.params.userId && e.status !== "withdrawn"), "This learner is not in the cohort");
    const learner = found(d.users.find((u) => u.id === enrolment.userId), "This learner is not in the cohort");
    const progress = learnerProgress(cohort, learner.id);
    if (!progress.certificateReady) throw new HttpError(409, "Not every requirement is met yet");
    if (d.certificates.some((c) => c.cohortId === cohort.id && c.userId === learner.id && !c.revokedAt)) throw new HttpError(409, "A certificate was already issued");
    const cert = {
      id: newId(), code: hex(6).toUpperCase(), userId: learner.id, cohortId: cohort.id, title: `${cohort.programme}: ${cohort.name}`, nameOnCertificate: `${learner.firstName} ${learner.lastName}`,
      checks: { at: now(), requirements: progress.requirements, attendance: progress.attendance.rate }, approvedBy: user.id, createdAt: now(),
    };
    d.certificates.push(cert);
    Object.assign(enrolment, { status: "completed", completedAt: now() });
    audit(user.id, "certificate.issued", "Certificate", cert.id, { userId: learner.id });
    return reply(201, { code: cert.code });
  });

  server.post("/content/certificates/:code/revoke", (req) => {
    const reason = text(req.body.reason, "Reason", { min: 5, max: 1000 });
    const user = managers();
    const cert = found(db().certificates.find((c) => c.code === req.params.code && !c.revokedAt));
    staffCohort(user, cert.cohortId);
    cert.revokedAt = now();
    audit(user.id, "certificate.revoked", "Certificate", cert.id, { reason });
    return { ok: true };
  });
}
